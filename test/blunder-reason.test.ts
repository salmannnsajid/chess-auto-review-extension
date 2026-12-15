import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { blunderReason } from '../src/blunder-reason.ts';
import type { PositionEvaluation } from '../src/review.ts';

const evaluation = (kind: 'cp' | 'mate', value: number, bestMove: string | null): PositionEvaluation => ({ score: { kind, value }, secondScore: null, bestMove, line: [] });

function positions(sans: string[], played: string) {
  const chess = new Chess();
  for (const san of sans) chess.move(san);
  const fenBefore = chess.fen();
  chess.move(played);
  return { fenBefore, fenAfter: chess.fen() };
}

test('explains a blunder that lets the opponent win a piece, and names the better move', () => {
  const { fenBefore, fenAfter } = positions(['e4', 'e5', 'Nf3'], 'Qg5');
  assert.deepEqual(blunderReason(fenBefore, fenAfter, evaluation('cp', -30, 'b8c6'), evaluation('cp', 900, 'f3g5'), 'Qg5'), {
    reason: 'This move lets your opponent take your queen with Nxg5.',
    better: 'Better was Nc6, moving your knight to c6.',
  });
});

test('explains a blunder that allows checkmate', () => {
  const { fenBefore, fenAfter } = positions(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5'], 'Nf6');
  const reason = blunderReason(fenBefore, fenAfter, evaluation('cp', -50, 'g7g6'), evaluation('mate', 1, 'h5f7'), 'Nf6');
  assert.equal(reason.reason, 'This move lets your opponent checkmate you with Qxf7#.');
  assert.equal(reason.better, 'Better was g6, moving your pawn to g6.');
});

test('explains a missed checkmate and a mate in several moves', () => {
  const { fenBefore, fenAfter } = positions(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'], 'd3');
  assert.deepEqual(blunderReason(fenBefore, fenAfter, evaluation('mate', 1, 'h5f7'), evaluation('cp', 0, 'f6h5'), 'd3'), {
    reason: 'You had checkmate with Qxf7#, but this move missed it.',
    better: null,
  });
  assert.equal(blunderReason(fenBefore, fenAfter, evaluation('mate', 3, 'h5f7'), evaluation('cp', 0, null), 'd3').reason, 'You had checkmate in 3 starting with Qxf7#, but this move missed it.');
  assert.equal(
    blunderReason(fenBefore, fenAfter, evaluation('cp', 0, null), evaluation('mate', 2, 'f6h5'), 'd3').reason,
    'This move lets your opponent force checkmate in 2 moves, starting with Nxh5.',
  );
});

test('falls back to a plain reason without engine moves', () => {
  const { fenBefore, fenAfter } = positions(['e4'], 'e5');
  assert.deepEqual(blunderReason(fenBefore, fenAfter, evaluation('cp', 0, null), evaluation('cp', 0, 'g1f3'), 'e5'), {
    reason: 'This move allows a strong reply: Nf3.',
    better: null,
  });
});

test("explains a blunder that misses taking a piece, without repeating it as the better move", () => {
  const { fenBefore, fenAfter } = positions(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4'], 'd3');
  assert.deepEqual(blunderReason(fenBefore, fenAfter, evaluation('cp', 150, 'f3d4'), evaluation('cp', 20, 'f8c5'), 'd3'), {
    reason: 'This move misses the chance to take their knight on d4 with Nxd4.',
    better: null,
  });
});

test('explains a blunder that throws away a winning position', () => {
  const { fenBefore, fenAfter } = positions(['e4'], 'e5');
  assert.deepEqual(blunderReason(fenBefore, fenAfter, evaluation('cp', 400, 'c7c5'), evaluation('cp', 0, 'g1f3'), 'e5'), {
    reason: 'You were winning, but this move lets your opponent back into the game. Their best answer is Nf3.',
    better: 'Better was c5, moving your pawn to c5.',
  });
});
