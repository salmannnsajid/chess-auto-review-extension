import { Chess, type Move } from 'chess.js';
import { gameAccuracy, sideToMoveCentipawns, whiteCentipawns, winPercent, type EngineScore } from './accuracy.ts';
import { classifyMove, sacrificedPiece } from './classify.ts';
import { capitalise, describeChoice } from './describe.ts';
import { MOVE_LABELS, type MoveLabel } from './labels.ts';
import type { LineMove, PlayerSummary, ReviewedMove, StockfishReview } from './messages.ts';
import { decodeTcn } from './tcn.ts';

export interface PositionEvaluation {
  score: EngineScore;
  secondScore: EngineScore | null;
  bestMove: string | null;
  line: string[];
}

export interface PlayedGame {
  fens: string[];
  moves: Move[];
}

const RECHECK_MAX_DROP = 10;

const isWhiteToMove = (fen: string) => fen.split(' ')[1] === 'w';
const moveNumberOf = (fen: string) => Number(fen.split(' ')[5]);
export const winForSideToMove = (score: EngineScore) => winPercent(sideToMoveCentipawns(score));

export function playGame(moveList: string, startFen?: string): PlayedGame {
  const chess = new Chess(startFen);
  const fens = [chess.fen()];
  const moves: Move[] = [];
  for (const move of decodeTcn(moveList)) {
    moves.push(chess.move(move));
    fens.push(chess.fen());
  }
  return { fens, moves };
}

const playUci = (chess: Chess, uciMove: string) => chess.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] });

export function formatScore(score: EngineScore, fen: string): string {
  const whiteToMove = isWhiteToMove(fen);
  if (score.kind === 'mate') {
    if (score.value === 0) return 'Checkmate';
    const whiteMates = score.value > 0 === whiteToMove;
    return `#${whiteMates ? '' : '-'}${Math.abs(score.value)}`;
  }
  const pawns = (whiteToMove ? score.value : -score.value) / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

function playLine(fen: string, uciMoves: string[]): LineMove[] {
  const chess = new Chess(fen);
  return uciMoves.map((uciMove) => {
    const move = playUci(chess, uciMove);
    return { san: move.san, played: { from: move.from, to: move.to }, fenAfter: move.after };
  });
}

export function positionsToRecheck(game: PlayedGame, evaluations: PositionEvaluation[]): number[] {
  const positions = new Set<number>();
  game.moves.forEach((move, ply) => {
    const drop = winForSideToMove(evaluations[ply].score) - (100 - winForSideToMove(evaluations[ply + 1].score));
    const nearBest = evaluations[ply].bestMove !== move.lan && drop < RECHECK_MAX_DROP;
    if (nearBest && sacrificedPiece(game.fens[ply], game.fens[ply + 1], move)) {
      positions.add(ply);
      positions.add(ply + 1);
    }
  });
  return [...positions];
}

function emptyCounts(): Record<MoveLabel, number> {
  return Object.fromEntries(MOVE_LABELS.map((label) => [label, 0])) as Record<MoveLabel, number>;
}

export function summariseGame(game: PlayedGame, evaluations: PositionEvaluation[], whiteName: string, blackName: string): StockfishReview {
  const whiteWinPercents = evaluations.map((evaluation, index) => winPercent(whiteCentipawns(evaluation.score, isWhiteToMove(game.fens[index]))));
  const accuracy = gameAccuracy(whiteWinPercents, isWhiteToMove(game.fens[0]));
  const white: PlayerSummary = { name: whiteName, accuracy: accuracy.white, counts: emptyCounts() };
  const black: PlayerSummary = { name: blackName, accuracy: accuracy.black, counts: emptyCounts() };
  const drops: number[] = [];

  const moves = game.moves.map((move, ply): ReviewedMove => {
    const fenBefore = game.fens[ply];
    const fenAfter = game.fens[ply + 1];
    const evaluation = evaluations[ply];
    const evaluationAfter = evaluations[ply + 1];
    const best = evaluation.bestMove ? playUci(new Chess(fenBefore), evaluation.bestMove) : null;
    const playedBest = best?.san === move.san;
    const winBefore = winForSideToMove(evaluation.score);
    const winAfter = 100 - winForSideToMove(evaluationAfter.score);
    drops.push(Math.max(0, winBefore - winAfter));
    const previousMove = game.moves[ply - 1];
    const label = classifyMove({
      playedBest,
      winBefore,
      winAfter,
      secondBestWin: evaluation.secondScore ? winForSideToMove(evaluation.secondScore) : null,
      opponentDrop: ply > 0 ? drops[ply - 1] : null,
      isSacrifice: sacrificedPiece(fenBefore, fenAfter, move) !== null,
      isRecapture: Boolean(move.captured && previousMove?.captured && previousMove.to === move.to),
      givesMate: move.san.endsWith('#'),
    });

    const isWhiteMove = move.color === 'w';
    (isWhiteMove ? white : black).counts[label]++;
    return {
      moveNumber: moveNumberOf(fenBefore),
      isWhiteMove,
      san: move.san,
      label,
      evalAfter: formatScore(evaluationAfter.score, fenAfter),
      whiteWinAfter: whiteWinPercents[ply + 1],
      bestMove: best && !playedBest ? capitalise(describeChoice(best)) : null,
      line: playLine(fenAfter, evaluationAfter.line),
      fenAfter,
      played: { from: move.from, to: move.to },
      better: best && !playedBest ? { from: best.from, to: best.to } : null,
    };
  });

  return {
    startFen: game.fens[0],
    startEval: formatScore(evaluations[0].score, game.fens[0]),
    startWhiteWin: whiteWinPercents[0],
    white,
    black,
    moves,
  };
}
