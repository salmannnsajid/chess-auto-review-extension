import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { classifyMove, labelByDrop, sacrificedPiece, type MoveFacts } from '../src/classify.ts';

const facts = (overrides: Partial<MoveFacts>): MoveFacts => ({
  playedBest: false,
  winBefore: 50,
  winAfter: 50,
  secondBestWin: null,
  opponentDrop: null,
  isSacrifice: false,
  isRecapture: false,
  givesMate: false,
  ...overrides,
});

function sacrificeCheck(fen: string, san: string) {
  const chess = new Chess(fen);
  const move = chess.move(san);
  return sacrificedPiece(fen, chess.fen(), move);
}

test('labels a move by how many winning-chance points it loses', () => {
  assert.equal(labelByDrop(0), 'Excellent');
  assert.equal(labelByDrop(1.9), 'Excellent');
  assert.equal(labelByDrop(2), 'Good');
  assert.equal(labelByDrop(5), 'Inaccuracy');
  assert.equal(labelByDrop(10), 'Mistake');
  assert.equal(labelByDrop(20), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 60, winAfter: 35 })), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 40, winAfter: 45 })), 'Excellent');
});

test('a mistake stays a Mistake whatever material it gives away', () => {
  assert.equal(classifyMove(facts({ winBefore: 95, winAfter: 82 })), 'Mistake');
});

test('the engine move is Best, or Great when every other move loses a lot', () => {
  assert.equal(classifyMove(facts({ playedBest: true, secondBestWin: 48 })), 'Best');
  assert.equal(classifyMove(facts({ playedBest: true, secondBestWin: null })), 'Best');
  assert.equal(classifyMove(facts({ playedBest: true, secondBestWin: 40 })), 'Great');
  assert.equal(classifyMove(facts({ playedBest: true, secondBestWin: 40, isRecapture: true })), 'Best');
  assert.equal(classifyMove(facts({ playedBest: true, winBefore: 100, winAfter: 100, secondBestWin: 20, givesMate: true })), 'Best');
});

test('giving back an opponent error is a Miss, but losing more than that is not', () => {
  assert.equal(classifyMove(facts({ winBefore: 80, winAfter: 55, opponentDrop: 30 })), 'Miss');
  assert.equal(classifyMove(facts({ winBefore: 80, winAfter: 30, opponentDrop: 30 })), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 80, winAfter: 55, opponentDrop: 4 })), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 80, winAfter: 74, opponentDrop: 30 })), 'Inaccuracy');
});

test('a sacrifice is Brilliant when it loses less than an inaccuracy and leaves you at least level', () => {
  const sacrifice = { isSacrifice: true };
  assert.equal(classifyMove(facts({ ...sacrifice, playedBest: true, winBefore: 60, winAfter: 61 })), 'Brilliant');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 60, winAfter: 57 })), 'Brilliant');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 60, winAfter: 54 })), 'Inaccuracy');
  assert.equal(classifyMove(facts({ ...sacrifice, playedBest: true, winBefore: 40, winAfter: 40 })), 'Best');
});

test('spots a piece left where it can be taken for less', () => {
  assert.equal(sacrificeCheck('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3', 'Bxf7+'), 'b');
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'Nc6'), null);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nf3'), null);
  assert.equal(sacrificeCheck('rnbqkbnr/ppp1pppp/8/3p4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2', 'Nxd5'), 'n');
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2', 'Ng5'), 'n');
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2', 'Nxe5'), null);
});

test('counts a piece left where it can be taken as given up, unless the move escapes check', () => {
  assert.equal(sacrificeCheck('rnbqkbnr/ppp1pppp/8/3p4/4N3/8/PPPPPPPP/R1BQKBNR w KQkq - 0 2', 'a3'), 'n');
  assert.equal(sacrificeCheck('4k3/8/8/8/8/1n6/8/R3K2r w Q - 0 1', 'Ke2'), null);
});

test('does not count a piece the opponent cannot legally take', () => {
  assert.equal(sacrificeCheck('4k3/4n3/8/8/4B3/8/8/K3R3 w - - 0 1', 'Bd5'), null);
  assert.equal(sacrificeCheck('4k3/4n3/8/8/4B3/8/8/K7 w - - 0 1', 'Bd5'), 'b');
});

test('does not count a piece left behind when taking it lets you win back as much at once', () => {
  assert.equal(sacrificeCheck('3q3k/8/3p4/4N3/8/8/8/3R3K w - - 0 1', 'Kg1'), null);
  assert.equal(sacrificeCheck('3q3k/8/3p4/4N3/8/8/8/7K w - - 0 1', 'Kg1'), 'n');
});
