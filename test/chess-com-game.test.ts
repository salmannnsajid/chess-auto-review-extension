import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameOnPage, parseFinishedGame } from '../src/chess-com-game.ts';

const response = (headers: Record<string, string>, moveList = 'mC0K') => ({ game: { moveList, pgnHeaders: headers } });

test('finds the game on game pages and review pages', () => {
  assert.deepEqual(gameOnPage('/game/live/188697531002'), { kind: 'live', id: '188697531002' });
  assert.deepEqual(gameOnPage('/game/daily/123'), { kind: 'daily', id: '123' });
  assert.deepEqual(gameOnPage('/analysis/game/live/456'), { kind: 'live', id: '456' });
  assert.deepEqual(gameOnPage('/game/188960647978'), { kind: 'live', id: '188960647978' });
  assert.equal(gameOnPage('/game/computer/2979686052'), null);
  assert.equal(gameOnPage('/games/archive'), null);
  assert.equal(gameOnPage('/play/online'), null);
  assert.equal(gameOnPage('/analysis/game/computer/1'), null);
  assert.equal(gameOnPage('/analysis/game/live/810b3fa8-f2e0-11f1-ac27-aeef6201000f'), null);
  assert.deepEqual(gameOnPage('/game/live/456/'), { kind: 'live', id: '456' });
});

test('accepts a finished standard game', () => {
  assert.deepEqual(parseFinishedGame(response({ White: 'Alice', Black: 'Bob', Result: '1-0' })), {
    moveList: 'mC0K',
    startFen: undefined,
    whiteName: 'Alice',
    blackName: 'Bob',
  });
});

test('keeps a custom start position and fills in missing names', () => {
  const fen = '8/1P6/8/8/8/8/6k1/4K3 w - - 0 1';
  assert.deepEqual(parseFinishedGame(response({ Result: '0-1', FEN: fen })), { moveList: 'mC0K', startFen: fen, whiteName: 'White', blackName: 'Black' });
});

test('rejects unfinished games, variants, empty games and unexpected data', () => {
  assert.equal(parseFinishedGame(response({ Result: '*' })), null);
  assert.equal(parseFinishedGame(response({})), null);
  assert.equal(parseFinishedGame(response({ Result: '1-0', Variant: 'Chess960' })), null);
  assert.equal(parseFinishedGame(response({ Result: '1-0' }, '')), null);
  assert.equal(parseFinishedGame({ game: { moveList: 5, pgnHeaders: { Result: '1-0' } } }), null);
  assert.equal(parseFinishedGame(null), null);
  assert.equal(parseFinishedGame('oops'), null);
});
