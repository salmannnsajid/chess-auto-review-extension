import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { MoveLabel } from './labels.ts';

export interface MoveFacts {
  playedBest: boolean;
  winBefore: number;
  winAfter: number;
  secondBestWin: number | null;
  opponentDrop: number | null;
  isSacrifice: boolean;
  isRecapture: boolean;
  givesMate: boolean;
}

const EXCELLENT_MAX_DROP = 2;
const GOOD_MAX_DROP = 5;
const INACCURACY_MAX_DROP = 10;
const MISTAKE_MAX_DROP = 20;
const ONLY_MOVE_GAP = 10;
const MISS_MIN_OPPONENT_DROP = 10;
const BRILLIANT_MIN_WIN_AFTER = 50;
const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

export function labelByDrop(drop: number): MoveLabel {
  if (drop < EXCELLENT_MAX_DROP) return 'Excellent';
  if (drop < GOOD_MAX_DROP) return 'Good';
  if (drop < INACCURACY_MAX_DROP) return 'Inaccuracy';
  if (drop < MISTAKE_MAX_DROP) return 'Mistake';
  return 'Blunder';
}

export function classifyMove(facts: MoveFacts): MoveLabel {
  const drop = Math.max(0, facts.winBefore - facts.winAfter);
  const soundSacrifice = facts.isSacrifice && (facts.playedBest || drop < GOOD_MAX_DROP) && facts.winAfter >= BRILLIANT_MIN_WIN_AFTER;
  if (soundSacrifice) return 'Brilliant';
  if (facts.playedBest) {
    const onlyMove = facts.secondBestWin !== null && facts.winBefore - facts.secondBestWin >= ONLY_MOVE_GAP;
    return onlyMove && !facts.isRecapture && !facts.givesMate ? 'Great' : 'Best';
  }
  const label = labelByDrop(drop);
  const gaveBackOpponentError =
    facts.opponentDrop !== null && facts.opponentDrop >= MISS_MIN_OPPONENT_DROP && drop >= INACCURACY_MAX_DROP && drop <= facts.opponentDrop;
  return gaveBackOpponentError ? 'Miss' : label;
}

function isEnPrise(board: Chess, square: Square, color: Color, value: number): boolean {
  const attackers = board.attackers(square);
  if (attackers.length === 0) return false;
  const cheapestAttacker = Math.min(...attackers.map((attacker) => PIECE_VALUES[board.get(attacker)?.type ?? 'k']));
  return board.attackers(square, color).length === 0 || cheapestAttacker < value;
}

function winsBackAtOnce(board: Chess, capture: Move, value: number): boolean {
  const afterCapture = new Chess(board.fen());
  afterCapture.move(capture);
  return afterCapture.moves({ verbose: true }).some((move) => move.captured && PIECE_VALUES[move.captured] >= value);
}

export function sacrificedPiece(fenBefore: string, fenAfter: string, move: Move): PieceSymbol | null {
  const board = new Chess(fenAfter);
  const captured = move.captured ? PIECE_VALUES[move.captured] : 0;
  const escapingCheck = new Chess(fenBefore).inCheck();
  const replies = board.moves({ verbose: true });
  const cheapestCapture = (square: Square) =>
    replies
      .filter((reply) => reply.to === square && reply.captured)
      .sort((first, second) => PIECE_VALUES[first.piece] - PIECE_VALUES[second.piece])[0];
  const given = board
    .board()
    .flat()
    .flatMap((piece) => (piece && piece.color === move.color && (!escapingCheck || piece.square === move.to) ? [piece] : []))
    .filter(({ type, square }) => type !== 'p' && type !== 'k' && PIECE_VALUES[type] > captured && isEnPrise(board, square, move.color, PIECE_VALUES[type]))
    .filter(({ type, square }) => {
      const capture = cheapestCapture(square);
      return capture !== undefined && (square === move.to || !winsBackAtOnce(board, capture, PIECE_VALUES[type]));
    })
    .sort((first, second) => PIECE_VALUES[second.type] - PIECE_VALUES[first.type]);
  return given[0]?.type ?? null;
}
