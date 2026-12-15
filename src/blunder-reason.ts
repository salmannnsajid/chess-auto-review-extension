import { Chess, type Move } from 'chess.js';
import { describeChoice, PIECE_NAMES } from './describe.ts';
import { winForSideToMove, type PositionEvaluation } from './review.ts';

export interface BlunderReason {
  reason: string;
  better: string | null;
}

function engineMove(fen: string, uciMove: string | null): Move | null {
  if (!uciMove) return null;
  try {
    return new Chess(fen).move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] });
  } catch {
    return null;
  }
}

const WINNING_CHANCE = 70;

function mateIn(evaluation: PositionEvaluation) {
  return evaluation.score.kind === 'mate' && evaluation.score.value > 0 ? evaluation.score.value : null;
}

function reason(reply: Move | null, best: Move | null, opponentMate: number | null, winBefore: number): BlunderReason {
  const better = best ? `Better was ${best.san}, ${describeChoice(best)}.` : null;
  if (reply && opponentMate === 1) return { reason: `This move lets your opponent checkmate you with ${reply.san}.`, better };
  if (reply && opponentMate !== null) return { reason: `This move lets your opponent force checkmate in ${opponentMate} moves, starting with ${reply.san}.`, better };
  if (reply?.captured && reply.captured !== 'p') return { reason: `This move lets your opponent take your ${PIECE_NAMES[reply.captured]} with ${reply.san}.`, better };
  if (best?.captured && best.captured !== 'p') return { reason: `This move misses the chance to take their ${PIECE_NAMES[best.captured]} on ${best.to} with ${best.san}.`, better: null };
  if (reply?.captured) return { reason: `This move lets your opponent take your ${PIECE_NAMES[reply.captured]} with ${reply.san}.`, better };
  if (reply && winBefore >= WINNING_CHANCE) return { reason: `You were winning, but this move lets your opponent back into the game. Their best answer is ${reply.san}.`, better };
  if (reply) return { reason: `This move allows a strong reply: ${reply.san}.`, better };
  return { reason: 'Stockfish found a much stronger move here.', better };
}

export function blunderReason(fenBefore: string, fenAfter: string, before: PositionEvaluation, after: PositionEvaluation, playedSan: string): BlunderReason {
  const best = engineMove(fenBefore, before.bestMove);
  const missedMate = mateIn(before);
  if (best && missedMate !== null) {
    const text = missedMate === 1 ? `You had checkmate with ${best.san}, but this move missed it.` : `You had checkmate in ${missedMate} starting with ${best.san}, but this move missed it.`;
    return { reason: text, better: null };
  }
  return reason(engineMove(fenAfter, after.bestMove), best && best.san !== playedSan ? best : null, mateIn(after), winForSideToMove(before.score));
}
