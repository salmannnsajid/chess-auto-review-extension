import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellOf, isLightSquare, piecesBySquare, squareAt } from '../src/board-geometry.ts';

test('reads every piece and its square from a FEN', () => {
  const pieces = piecesBySquare('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2');
  assert.equal(pieces.size, 32);
  assert.equal(pieces.get('e4'), 'wP');
  assert.equal(pieces.get('e5'), 'bP');
  assert.equal(pieces.get('e1'), 'wK');
  assert.equal(pieces.get('d8'), 'bQ');
  assert.equal(pieces.get('e2'), undefined);
});

test('puts a1 bottom left for White and top right for Black', () => {
  assert.deepEqual(cellOf('a1', false), { column: 0, row: 7 });
  assert.deepEqual(cellOf('a1', true), { column: 7, row: 0 });
  assert.deepEqual(cellOf('h8', false), { column: 7, row: 0 });
  assert.deepEqual(cellOf('e4', true), { column: 3, row: 3 });
});

test('finds the same square back from its cell in both orientations', () => {
  for (const blackAtBottom of [false, true]) {
    for (const square of ['a1', 'h1', 'a8', 'h8', 'e4', 'c6']) {
      assert.equal(squareAt(cellOf(square, blackAtBottom), blackAtBottom), square);
    }
  }
});

test('colours a1 dark and h1 light', () => {
  assert.equal(isLightSquare('a1'), false);
  assert.equal(isLightSquare('h1'), true);
  assert.equal(isLightSquare('e4'), true);
});
