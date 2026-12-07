import { Chess, type Move, type PieceSymbol } from 'chess.js';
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
  materialLost: number;
}

const EXCELLENT_MAX_DROP = 2;
const GOOD_MAX_DROP = 5;
const INACCURACY_MAX_DROP = 10;
const MISTAKE_MAX_DROP = 20;
const ONLY_MOVE_GAP = 10;
const MISS_MIN_OPPONENT_DROP = 10;
const LOST_PIECE_VALUE = 3;
const BRILLIANT_MAX_WIN_WITHOUT_SACRIFICE = 90;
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
  if (facts.playedBest) {
    const neededSacrifice =
      facts.isSacrifice &&
      facts.secondBestWin !== null &&
      facts.secondBestWin <= BRILLIANT_MAX_WIN_WITHOUT_SACRIFICE &&
      facts.winAfter >= BRILLIANT_MIN_WIN_AFTER;
    if (neededSacrifice) return 'Brilliant';
    const onlyMove = facts.secondBestWin !== null && facts.winBefore - facts.secondBestWin >= ONLY_MOVE_GAP;
    return onlyMove && !facts.isRecapture && !facts.givesMate ? 'Great' : 'Best';
  }
  const label = labelByDrop(drop);
  if (label === 'Mistake' && facts.materialLost >= LOST_PIECE_VALUE) return 'Blunder';
  const gaveBackOpponentError =
    facts.opponentDrop !== null && facts.opponentDrop >= MISS_MIN_OPPONENT_DROP && drop >= INACCURACY_MAX_DROP && drop <= facts.opponentDrop;
  return gaveBackOpponentError ? 'Miss' : label;
}

export function isSacrifice(fenAfter: string, move: Move): boolean {
  const piece = move.promotion ?? move.piece;
  if (piece === 'p' || piece === 'k') return false;
  const captured = move.captured ? PIECE_VALUES[move.captured] : 0;
  if (PIECE_VALUES[piece] <= captured) return false;

  const chess = new Chess(fenAfter);
  const attackers = chess.attackers(move.to);
  if (attackers.length === 0) return false;
  const defenders = chess.attackers(move.to, move.color);
  const cheapestAttacker = Math.min(...attackers.map((square) => PIECE_VALUES[chess.get(square)?.type ?? 'k']));
  return defenders.length === 0 || cheapestAttacker < PIECE_VALUES[piece];
}
