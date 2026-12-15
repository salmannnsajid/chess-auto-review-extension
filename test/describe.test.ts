import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess, type Move } from 'chess.js';
import { describeChoice } from '../src/describe.ts';

const QUEEN_ATTACK = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

const play = (fen: string, san: string): { move: Move } => ({ move: new Chess(fen).move(san) });

test('describes a chosen move as an action', () => {
  assert.equal(describeChoice(play(QUEEN_ATTACK, 'Nf6').move), 'moving your knight to f6');
  assert.equal(describeChoice(play(QUEEN_ATTACK, 'g6').move), 'moving your pawn to g6');
  assert.equal(describeChoice(play('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Bxf7+').move), 'taking their pawn on f7 with your bishop, giving check');
  assert.equal(describeChoice(play('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O').move), 'castling kingside');
  assert.equal(describeChoice(play('8/1P6/8/8/8/8/6k1/4K3 w - - 0 1', 'b8=Q').move), 'moving your pawn to b8 and making a queen');
});

