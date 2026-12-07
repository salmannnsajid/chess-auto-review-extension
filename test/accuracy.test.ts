import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameAccuracy, moveAccuracy, sideToMoveCentipawns, whiteCentipawns, winPercent } from '../src/accuracy.ts';

test('win percent is 50 at equality and grows with the advantage', () => {
  assert.equal(winPercent(0), 50);
  assert.ok(winPercent(300) > 75 && winPercent(300) < 76);
  assert.ok(Math.abs(winPercent(-300) + winPercent(300) - 100) < 1e-9);
});

test('scores are turned to White’s view and capped', () => {
  assert.equal(whiteCentipawns({ kind: 'cp', value: 120 }, true), 120);
  assert.equal(whiteCentipawns({ kind: 'cp', value: 120 }, false), -120);
  assert.equal(whiteCentipawns({ kind: 'cp', value: 5000 }, true), 1000);
  assert.equal(whiteCentipawns({ kind: 'mate', value: 3 }, false), -1000);
  assert.equal(whiteCentipawns({ kind: 'mate', value: -2 }, false), 1000);
  assert.equal(whiteCentipawns({ kind: 'mate', value: 0 }, true), -1000);
  assert.equal(sideToMoveCentipawns({ kind: 'cp', value: -1500 }), -1000);
});

test('move accuracy is 100 when nothing is lost and falls with the loss', () => {
  assert.equal(moveAccuracy(50, 50), 100);
  assert.equal(moveAccuracy(50, 60), 100);
  assert.ok(Math.abs(moveAccuracy(60, 50) - 64.58) < 0.01);
  assert.equal(moveAccuracy(100, 0), 0);
});

test('game accuracy is 100 for both players when nothing changes', () => {
  assert.deepEqual(gameAccuracy([50, 50, 50, 50, 50], true), { white: 100, black: 100 });
});

test('game accuracy only lowers the player who lost ground', () => {
  const result = gameAccuracy([50, 50, 50, 20, 20], true);
  assert.equal(result.black, 100);
  assert.ok(result.white !== null && result.white < 40);
});

test('game accuracy handles a game that starts with Black to move', () => {
  const result = gameAccuracy([50, 80, 80], false);
  assert.ok(result.black !== null && result.black < 40);
  assert.equal(result.white, 100);
});

test('a player without moves has no accuracy', () => {
  assert.deepEqual(gameAccuracy([50], true), { white: null, black: null });
  assert.deepEqual(gameAccuracy([50, 50], true), { white: 100, black: null });
});
