import { Chess, type Move } from 'chess.js';
import { gameAccuracy, sideToMoveCentipawns, whiteCentipawns, winPercent, type EngineScore } from './accuracy.ts';
import { classifyMove, isSacrifice } from './classify.ts';
import { explainMove, pieceValue, previewLine } from './explain.ts';
import { MOVE_LABELS, type MoveLabel } from './labels.ts';
import type { PlayerSummary, ReviewedMove, StockfishReview } from './messages.ts';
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

const isWhiteToMove = (fen: string) => fen.split(' ')[1] === 'w';
const moveNumberOf = (fen: string) => Number(fen.split(' ')[5]);
const winForSideToMove = (score: EngineScore) => winPercent(sideToMoveCentipawns(score));
const mateForSideToMove = (score: EngineScore) => (score.kind === 'mate' && score.value > 0 ? score.value : null);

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

function playUciMove(fen: string, uciMove: string) {
  const chess = new Chess(fen);
  return chess.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] });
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
    const evaluation = evaluations[ply];
    const winBefore = winForSideToMove(evaluation.score);
    const winAfter = 100 - winForSideToMove(evaluations[ply + 1].score);
    drops.push(Math.max(0, winBefore - winAfter));
    const best = evaluation.bestMove ? playUciMove(fenBefore, evaluation.bestMove) : null;
    const previousMove = game.moves[ply - 1];
    const sacrifice = isSacrifice(game.fens[ply + 1], move);
    const replyLine = previewLine(game.fens[ply + 1], evaluations[ply + 1].line, move.color);
    const materialLost = -((replyLine?.materialChange ?? 0) + (move.captured ? pieceValue(move.captured) : 0));
    const label = classifyMove({
      playedBest: best?.san === move.san,
      winBefore,
      winAfter,
      secondBestWin: evaluation.secondScore ? winForSideToMove(evaluation.secondScore) : null,
      opponentDrop: ply > 0 ? drops[ply - 1] : null,
      isSacrifice: sacrifice,
      isRecapture: Boolean(move.captured && previousMove?.captured && previousMove.to === move.to),
      givesMate: move.san.endsWith('#'),
      materialLost,
    });

    const explanation = explainMove({
      played: move,
      label,
      best,
      winBefore,
      winAfter,
      mateForMover: mateForSideToMove(evaluation.score),
      mateAgainstMover: mateForSideToMove(evaluations[ply + 1].score),
      bestLine: previewLine(fenBefore, evaluation.line, move.color),
      replyLine,
      sacrificedPiece: sacrifice ? (move.promotion ?? move.piece) : null,
    });

    const isWhiteMove = move.color === 'w';
    (isWhiteMove ? white : black).counts[label]++;
    return {
      moveNumber: moveNumberOf(fenBefore),
      isWhiteMove,
      san: move.san,
      label,
      explanation,
      fenAfter: game.fens[ply + 1],
      played: { from: move.from, to: move.to },
      better: best && best.san !== move.san ? { from: best.from, to: best.to } : null,
    };
  });

  return { startFen: game.fens[0], white, black, moves };
}
