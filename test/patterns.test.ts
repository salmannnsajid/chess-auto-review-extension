import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import type { ScanGame } from '../src/messages.ts';
import {
  clockSeconds,
  findBlunders,
  focusTips,
  gamePhase,
  openingName,
  positionsToConfirm,
  startingSeconds,
  summarisePatterns,
  type Blunder,
  type GameFindings,
  type PatternReport,
} from '../src/patterns.ts';
import type { PlayedGame, PositionEvaluation } from '../src/review.ts';

const cp = (value: number): PositionEvaluation => ({ score: { kind: 'cp', value }, secondScore: null, bestMove: null, line: [] });

function played(sans: string[]): PlayedGame {
  const chess = new Chess();
  const fens = [chess.fen()];
  const moves = sans.map((san) => {
    const move = chess.move(san);
    fens.push(chess.fen());
    return move;
  });
  return { fens, moves };
}

const scanGame = (overrides: Partial<ScanGame>): ScanGame => ({
  moveList: '',
  playerIsWhite: false,
  opening: 'Kings Pawn Opening',
  clocks: [],
  startingSeconds: 180,
  result: 'loss',
  opponent: 'Alice',
  url: 'https://www.chess.com/game/live/1',
  playedAt: 1765000000000,
  ...overrides,
});

const blunder = (overrides: Partial<Blunder>): Blunder => ({
  phase: 'middlegame',
  lowOnTime: null,
  hungPiece: null,
  winBefore: 60,
  drop: 30,
  moveNumber: 20,
  san: 'Nf3',
  from: 'g1',
  to: 'f3',
  fenBefore: '',
  fenAfter: '',
  reason: 'This move lets your opponent take your knight with Nxf3.',
  better: null,
  ...overrides,
});

const findings = (overrides: Partial<GameFindings>): GameFindings => ({
  playerIsWhite: true,
  opening: null,
  result: 'win',
  opponent: 'Bob',
  url: null,
  playedAt: null,
  blunders: [],
  mistakes: 0,
  opponentBlunders: 0,
  punishedBlunders: 0,
  ...overrides,
});

const report = (overrides: Partial<PatternReport>): PatternReport => ({
  games: 10,
  record: { win: 5, draw: 0, loss: 5 },
  lossesWithBlunder: 3,
  cleanGames: 2,
  blunders: 10,
  mistakes: 4,
  phases: { opening: 3, middlegame: 4, endgame: 3 },
  timedBlunders: 10,
  lowTimeBlunders: 0,
  hungPieces: [],
  opponentBlunders: 0,
  punishedBlunders: 0,
  openings: [],
  blundersByCost: [],
  ...overrides,
});

const queenBlunder = played(['e4', 'e5', 'Nf3', 'Qg5']);
const queenBlunderEvaluations = [cp(30), cp(-30), cp(30), cp(-30), cp(900)];

test('splits a game into opening, middlegame and endgame', () => {
  assert.equal(gamePhase(new Chess().fen()), 'opening');
  assert.equal(gamePhase('r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 11'), 'middlegame');
  assert.equal(gamePhase('8/5pk1/6p1/3R4/5P2/r5P1/5K2/8 w - - 0 45'), 'endgame');
  assert.equal(gamePhase('4k3/8/8/8/8/8/8/R2QK2R w - - 0 5'), 'endgame');
});

test('names the opening family from Chess.com opening links', () => {
  assert.equal(openingName('https://www.chess.com/openings/Reti-Opening-Nimzo-Larsen-Variation-2...g6-3.Bb2'), 'Reti Opening');
  assert.equal(openingName('https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation-6.Be3'), 'Sicilian Defense');
  assert.equal(openingName('https://www.chess.com/openings/Kings-Gambit-Accepted'), 'Kings Gambit');
  assert.equal(openingName('https://www.chess.com/openings/Caro-Kann-Defense'), 'Caro Kann Defense');
  assert.equal(openingName('https://www.chess.com/openings/Nimzowitsch-Larsen-1...e5'), 'Nimzowitsch Larsen');
  assert.equal(openingName('https://www.chess.com/openings/1.e4'), null);
  assert.equal(openingName('https://www.chess.com/games'), null);
});

test('reads clock times from the PGN in seconds', () => {
  assert.deepEqual(clockSeconds('1. e4 {[%clk 0:04:59.9]} 1... e5 {[%clk 1:02:03]}'), [299.9, 3723]);
  assert.deepEqual(clockSeconds('1. e4 e5'), []);
});

test('reads the starting time of live games only', () => {
  assert.equal(startingSeconds('300'), 300);
  assert.equal(startingSeconds('180+2'), 180);
  assert.equal(startingSeconds('1/86400'), null);
});

test("finds the player's blunders with their phase, clock, hanging piece, move and drop", () => {
  const result = findBlunders(queenBlunder, queenBlunderEvaluations, scanGame({ clocks: [175, 170, 165, 10] }));
  assert.equal(result.blunders.length, 1);
  const [found] = result.blunders;
  assert.deepEqual(
    { ...found, winBefore: Math.round(found.winBefore), drop: Math.round(found.drop) },
    { phase: 'opening', lowOnTime: true, hungPiece: 'q', winBefore: 47, drop: 44, moveNumber: 2, san: 'Qg5', from: 'd8', to: 'g5', fenBefore: queenBlunder.fens[3], fenAfter: queenBlunder.fens[4], reason: 'Stockfish found a much stronger move here.', better: null },
  );
  assert.equal(result.opening, 'Kings Pawn Opening');
  assert.equal(result.result, 'loss');
  assert.equal(result.opponent, 'Alice');
  assert.equal(result.playedAt, 1765000000000);
});

test("re-checks only the positions around the player's blunders", () => {
  assert.deepEqual(positionsToConfirm(queenBlunder, queenBlunderEvaluations, false), [3, 4]);
  assert.deepEqual(positionsToConfirm(queenBlunder, queenBlunderEvaluations, true), []);
});

test("ignores the opponent's blunders and clocks that don't match the moves", () => {
  assert.deepEqual(findBlunders(queenBlunder, queenBlunderEvaluations, scanGame({ playerIsWhite: true })).blunders, []);
  assert.equal(findBlunders(queenBlunder, queenBlunderEvaluations, scanGame({ clocks: [175, 170] })).blunders[0].lowOnTime, null);
});

test('leaves out time trouble when the game has no starting time', () => {
  const result = findBlunders(queenBlunder, queenBlunderEvaluations, scanGame({ clocks: [175, 170, 165, 10], startingSeconds: null }));
  assert.equal(result.blunders[0].lowOnTime, null);
});

test('counts mistakes, and whether the player punished the opponent’s blunders', () => {
  const game = played(['e4', 'e5', 'Nf3', 'Qg5', 'Nxg5', 'a6']);
  const punished = [cp(30), cp(-30), cp(30), cp(-30), cp(900), cp(-900), cp(900)];
  const asWhite = findBlunders(game, punished, scanGame({ playerIsWhite: true }));
  assert.deepEqual([asWhite.opponentBlunders, asWhite.punishedBlunders, asWhite.mistakes], [1, 1, 0]);

  const gaveItBack = [cp(30), cp(-30), cp(30), cp(-30), cp(900), cp(-60), cp(60)];
  const missed = findBlunders(game, gaveItBack, scanGame({ playerIsWhite: true }));
  assert.deepEqual([missed.opponentBlunders, missed.punishedBlunders, missed.blunders.length], [1, 0, 1]);

  const mistake = [cp(30), cp(-30), cp(30), cp(-30), cp(160), cp(-160), cp(160)];
  assert.equal(findBlunders(game, mistake, scanGame({})).mistakes, 1);
});

test('adds up record, blunders by phase, clock and hanging piece', () => {
  const summary = summarisePatterns([
    findings({ result: 'loss', blunders: [blunder({ phase: 'endgame', lowOnTime: true, hungPiece: 'n' }), blunder({ lowOnTime: false, hungPiece: 'n' })], mistakes: 2 }),
    findings({ playerIsWhite: false, result: 'draw', blunders: [blunder({ hungPiece: 'q' })], opponentBlunders: 3, punishedBlunders: 2 }),
    findings({ result: 'win' }),
    findings({ result: 'loss' }),
  ]);
  assert.equal(summary.games, 4);
  assert.deepEqual(summary.record, { win: 1, draw: 1, loss: 2 });
  assert.equal(summary.lossesWithBlunder, 1);
  assert.equal(summary.cleanGames, 2);
  assert.equal(summary.blunders, 3);
  assert.equal(summary.mistakes, 2);
  assert.deepEqual(summary.phases, { opening: 0, middlegame: 2, endgame: 1 });
  assert.equal(summary.timedBlunders, 2);
  assert.equal(summary.lowTimeBlunders, 1);
  assert.deepEqual(summary.hungPieces, [
    { piece: 'n', count: 2 },
    { piece: 'q', count: 1 },
  ]);
  assert.deepEqual([summary.opponentBlunders, summary.punishedBlunders], [3, 2]);
});

test('lists every blunder, costliest first, with its game', () => {
  const summary = summarisePatterns([
    findings({ opponent: 'Ann', url: 'https://www.chess.com/game/live/1', playedAt: 1765000000000, blunders: [blunder({ drop: 25, san: 'Qh5' }), blunder({ drop: 60, san: 'Rxe4' })] }),
    findings({ opponent: 'Ben', playerIsWhite: false, blunders: [blunder({ drop: 40, san: 'Bc5' }), blunder({ drop: 21, san: 'h6' })] }),
  ]);
  assert.deepEqual(
    summary.blundersByCost.map(({ san, opponent, playerIsWhite, url, playedAt }) => ({ san, opponent, playerIsWhite, url, playedAt })),
    [
      { san: 'Rxe4', opponent: 'Ann', playerIsWhite: true, url: 'https://www.chess.com/game/live/1', playedAt: 1765000000000 },
      { san: 'Bc5', opponent: 'Ben', playerIsWhite: false, url: null, playedAt: null },
      { san: 'Qh5', opponent: 'Ann', playerIsWhite: true, url: 'https://www.chess.com/game/live/1', playedAt: 1765000000000 },
      { san: 'h6', opponent: 'Ben', playerIsWhite: false, url: null, playedAt: null },
    ],
  );
});

test('lists the openings played, most played first', () => {
  const summary = summarisePatterns([
    ...['Italian Game', 'French Defense', 'Italian Game', 'Englund Gambit', 'French Defense', 'Italian Game'].map((opening) => findings({ opening })),
    findings({ opening: null }),
  ]);
  assert.deepEqual(summary.openings, [
    { name: 'Italian Game', games: 3 },
    { name: 'French Defense', games: 2 },
    { name: 'Englund Gambit', games: 1 },
  ]);
});

test('suggests what to work on, strongest pattern first', () => {
  const tips = focusTips(
    report({
      phases: { opening: 1, middlegame: 2, endgame: 7 },
      lowTimeBlunders: 5,
      hungPieces: [
        { piece: 'r', count: 3 },
        { piece: 'n', count: 1 },
      ],
      opponentBlunders: 10,
      punishedBlunders: 1,
    }),
  );
  assert.deepEqual(
    tips.map((tip) => tip.title),
    ['Missed chances', 'Time trouble', 'Hanging pieces', 'Endgame blunders'],
  );
  assert.match(tips[0].text, /blundered 10 times, and you made them pay only once\./);
  assert.match(tips[1].text, /^5 of your blunders .* less than 10%/);
  assert.match(tips[2].text, /^4 of your 10 blunders .* most often a rook/);
  assert.match(tips[3].text, /^70% of your blunders happen in the endgame/);
});

test('leaves out missed chances when the opponent blundered only a few times', () => {
  const tips = focusTips(report({ opponentBlunders: 2, punishedBlunders: 0 }));
  assert.ok(!tips.some((tip) => tip.title === 'Missed chances'));
});

test('says so when no pattern stands out, when there are no blunders or no games', () => {
  assert.deepEqual(
    focusTips(report({})).map((tip) => tip.title),
    ['No single pattern'],
  );
  assert.deepEqual(
    focusTips(report({ blunders: 0, phases: { opening: 0, middlegame: 0, endgame: 0 } })).map((tip) => tip.title),
    ['Clean play'],
  );
  assert.deepEqual(focusTips(report({ games: 0, blunders: 0 })), []);
});
