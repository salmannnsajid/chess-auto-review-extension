import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { isValidUsername, loadRecentGames, parseArchiveGame } from '../src/chess-com-archive.ts';

const apiGame = (overrides: Record<string, unknown> = {}) => ({
  rules: 'chess',
  tcn: 'mC0K',
  initial_setup: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  time_class: 'blitz',
  time_control: '180+2',
  eco: 'https://www.chess.com/openings/Kings-Pawn-Opening-1...e5',
  pgn: '1. e4 {[%clk 0:02:59]} 1... e5 {[%clk 0:02:58]} 1-0',
  url: 'https://www.chess.com/game/live/123',
  end_time: 1765000000,
  white: { username: 'Alice', result: 'win' },
  black: { username: 'Bob', result: 'resigned' },
  ...overrides,
});

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

function serve(responses: Record<string, unknown>) {
  const requested: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requested.push(url);
    return url in responses ? Response.json(responses[url]) : new Response('Not found', { status: 404 });
  };
  return requested;
}

test("reads an API game from the player's side", () => {
  assert.deepEqual(parseArchiveGame(apiGame(), 'bob', 'all'), {
    moveList: 'mC0K',
    startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    playerIsWhite: false,
    opening: 'Kings Pawn Opening',
    clocks: [179, 178],
    startingSeconds: 180,
    result: 'loss',
    opponent: 'Alice',
    url: 'https://www.chess.com/game/live/123',
    playedAt: 1765000000000,
  });
  assert.equal(parseArchiveGame(apiGame(), 'ALICE', 'blitz')?.playerIsWhite, true);
});

test("reads the player's result and drops links that are not Chess.com games", () => {
  assert.equal(parseArchiveGame(apiGame(), 'alice', 'all')?.result, 'win');
  assert.equal(parseArchiveGame(apiGame({ black: { username: 'Bob', result: 'repetition' } }), 'bob', 'all')?.result, 'draw');
  assert.equal(parseArchiveGame(apiGame({ black: { username: 'Bob', result: 'timeout' } }), 'bob', 'all')?.result, 'loss');
  assert.equal(parseArchiveGame(apiGame({ url: 'javascript:alert(1)' }), 'bob', 'all')?.url, null);
  assert.equal(parseArchiveGame(apiGame({ url: 'https://evil.example/game/1' }), 'bob', 'all')?.url, null);
});

test('leaves the date out when Chess.com gives no end time', () => {
  assert.equal(parseArchiveGame(apiGame({ end_time: undefined }), 'bob', 'all')?.playedAt, null);
  assert.equal(parseArchiveGame(apiGame({ end_time: '1765000000' }), 'bob', 'all')?.playedAt, null);
});

test('skips games of another time control, another player, other variants or without moves', () => {
  assert.equal(parseArchiveGame(apiGame(), 'bob', 'rapid'), null);
  assert.equal(parseArchiveGame(apiGame(), 'carol', 'all'), null);
  assert.equal(parseArchiveGame(apiGame({ rules: 'chess960' }), 'bob', 'all'), null);
  assert.equal(parseArchiveGame(apiGame({ tcn: '' }), 'bob', 'all'), null);
  assert.equal(parseArchiveGame(null, 'bob', 'all'), null);
});

test('accepts only valid Chess.com usernames', () => {
  assert.ok(isValidUsername('Hikaru'));
  assert.ok(isValidUsername('some_player-1'));
  assert.ok(!isValidUsername('ab'));
  assert.ok(!isValidUsername('bob/../x'));
  assert.ok(!isValidUsername('a'.repeat(26)));
});

test('loads the most recent games first, across months, up to the count', async () => {
  const root = 'https://api.chess.com/pub/player/bob';
  const requested = serve({
    [`${root}/games/archives`]: { archives: [`${root}/games/2026/10`, `${root}/games/2026/11`, `${root}/games/2026/12`] },
    [`${root}/games/2026/12`]: { games: [apiGame({ tcn: 'mC0K' }), apiGame({ time_class: 'bullet' })] },
    [`${root}/games/2026/11`]: { games: [apiGame({ tcn: 'lB0K' }), apiGame({ tcn: 'mC9I' })] },
  });
  const games = await loadRecentGames('Bob', 'blitz', 3);
  assert.deepEqual(
    games?.map((game) => game.moveList),
    ['mC0K', 'mC9I', 'lB0K'],
  );
  assert.ok(!requested.includes(`${root}/games/2026/10`));
});

test('searches only the 12 most recent months the player played', async () => {
  const root = 'https://api.chess.com/pub/player/bob';
  const months = Array.from({ length: 13 }, (_, index) => `${root}/games/2025/${String(index + 1).padStart(2, '0')}`);
  const requested = serve({
    [`${root}/games/archives`]: { archives: months },
    [months[0]]: { games: [apiGame({ time_class: 'daily' })] },
  });
  assert.deepEqual(await loadRecentGames('Bob', 'daily', 10), []);
  assert.ok(!requested.includes(months[0]));
  assert.ok(requested.includes(months[1]));
});

test('returns null for an unknown player and throws when Chess.com fails', async () => {
  serve({});
  assert.equal(await loadRecentGames('nobody', 'all', 30), null);
  globalThis.fetch = async () => new Response('Error', { status: 500 });
  await assert.rejects(loadRecentGames('bob', 'all', 30));
});
