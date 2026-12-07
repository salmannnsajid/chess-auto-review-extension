import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { classifyMove, isSacrifice, labelByDrop, type MoveFacts } from '../src/classify.ts';

const facts = (overrides: Partial<MoveFacts>): MoveFacts => ({
  playedBest: false,
  winBefore: 50,
  winAfter: 50,
  secondBestWin: null,
  opponentDrop: null,
  isSacrifice: false,
  isRecapture: false,
  givesMate: false,
  materialLost: 0,
  ...overrides,
});

function sacrificeCheck(fen: string, san: string) {
  const chess = new Chess(fen);
  const move = chess.move(san);
  return isSacrifice(chess.fen(), move);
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

test('a mistake that gives away a piece or more is a Blunder', () => {
  assert.equal(classifyMove(facts({ winBefore: 95, winAfter: 82, materialLost: 5 })), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 95, winAfter: 82, materialLost: 3 })), 'Blunder');
  assert.equal(classifyMove(facts({ winBefore: 95, winAfter: 82, materialLost: 2 })), 'Mistake');
  assert.equal(classifyMove(facts({ winBefore: 60, winAfter: 54, materialLost: 5 })), 'Inaccuracy');
  assert.equal(classifyMove(facts({ winBefore: 80, winAfter: 65, materialLost: 5, opponentDrop: 30 })), 'Blunder');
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

test('a best-move sacrifice is Brilliant when you would not be crushing without it', () => {
  const sacrifice = { isSacrifice: true, playedBest: true };
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 60, winAfter: 61, secondBestWin: 55 })), 'Brilliant');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 100, winAfter: 100, secondBestWin: 30 })), 'Brilliant');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 98, winAfter: 98, secondBestWin: 95 })), 'Best');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 40, winAfter: 40, secondBestWin: 35 })), 'Best');
  assert.equal(classifyMove(facts({ ...sacrifice, winBefore: 60, winAfter: 60, secondBestWin: null })), 'Best');
  assert.equal(classifyMove(facts({ isSacrifice: true, winBefore: 60, winAfter: 59, secondBestWin: 55 })), 'Excellent');
});

test('spots a piece left where it can be taken for less', () => {
  assert.equal(sacrificeCheck('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3', 'Bxf7+'), true);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'Nc6'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'Nxe5'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nf3'), false);
  assert.equal(sacrificeCheck('rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3', 'Nd5'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Qh5'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Qg4'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/ppp1pppp/8/3p4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2', 'Nxd5'), true);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2', 'Ng5'), true);
  assert.equal(sacrificeCheck('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2', 'Nxe5'), false);
  assert.equal(sacrificeCheck('rnbqkbnr/ppp2ppp/3p4/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3', 'Nxe5'), true);
});
