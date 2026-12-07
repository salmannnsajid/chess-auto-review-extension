import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playGame, summariseGame, type PositionEvaluation } from '../src/review.ts';

const cp = (value: number, bestMove: string | null, second: number | null = null): PositionEvaluation => ({
  score: { kind: 'cp', value },
  secondScore: second === null ? null : { kind: 'cp', value: second },
  bestMove,
  line: bestMove ? [bestMove] : [],
});

test('plays the decoded moves and records every position', () => {
  const game = playGame('mC0K');
  assert.deepEqual(
    game.moves.map((move) => move.san),
    ['e4', 'e5'],
  );
  assert.equal(game.fens.length, 3);
  assert.equal(game.fens[2].split(' ')[1], 'w');
});

test('throws on an illegal move', () => {
  assert.throws(() => playGame('mK'));
});

test('labels every move, counts the labels and gives the best move for bad ones', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(30, 'e2e4', 20), cp(-30, 'c7c5', -40), cp(500, 'g1f3')], 'Alice', 'Bob');
  assert.deepEqual(
    summary.moves.map(({ moveNumber, isWhiteMove, san, label }) => ({ moveNumber, isWhiteMove, san, label })),
    [
      { moveNumber: 1, isWhiteMove: true, san: 'e4', label: 'Best' },
      { moveNumber: 1, isWhiteMove: false, san: 'e5', label: 'Blunder' },
    ],
  );
  assert.match(summary.moves[1].explanation, /^Moving your pawn to e5 is a blunder\./);
  assert.match(summary.moves[1].explanation, /Better was moving your pawn to c5\./);
  assert.equal(summary.white.counts.Best, 1);
  assert.equal(summary.black.counts.Blunder, 1);
  assert.equal(summary.black.counts.Best, 0);
  assert.equal(summary.black.name, 'Bob');
});

test('gives the board the start position, each position, the played squares and a better move only when one exists', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(30, 'e2e4', 20), cp(-30, 'c7c5', -40), cp(500, 'g1f3')], 'Alice', 'Bob');
  assert.equal(summary.startFen, game.fens[0]);
  assert.equal(summary.moves[1].fenAfter, game.fens[2]);
  assert.deepEqual(summary.moves[1].played, { from: 'e7', to: 'e5' });
  assert.deepEqual(summary.moves[1].better, { from: 'c7', to: 'c5' });
  assert.equal(summary.moves[0].better, null);
});

test('marks an only-good engine move as Great', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(0, 'e2e4', -200), cp(0, 'e7e5'), cp(0, 'g1f3')], 'Alice', 'Bob');
  assert.equal(summary.moves[0].label, 'Great');
  assert.equal(summary.moves[1].label, 'Best');
});

test('labels a reply that only gives back the opponent error as a Miss', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(0, 'd2d4'), cp(300, 'c7c5'), cp(-20, 'g1f3')], 'Alice', 'Bob');
  assert.equal(summary.moves[0].label, 'Blunder');
  assert.equal(summary.moves[1].label, 'Miss');
  assert.match(summary.moves[1].explanation, /Better was moving your pawn to c5/);
});

test('upgrades a mistake to a Blunder when the reply wins a piece, and says what is lost', () => {
  const hangingRook = '4k3/8/8/8/8/8/1b6/R3K3 w - - 0 1';
  const game = playGame('em', hangingRook);
  const evaluations: PositionEvaluation[] = [
    { score: { kind: 'cp', value: 900 }, secondScore: null, bestMove: 'a1a7', line: ['a1a7'] },
    { score: { kind: 'cp', value: -400 }, secondScore: null, bestMove: 'b2a1', line: ['b2a1'] },
  ];
  const [move] = summariseGame(game, evaluations, 'Alice', 'Bob').moves;
  assert.equal(move.san, 'Ke2');
  assert.equal(move.label, 'Blunder');
  assert.match(move.explanation, /It loses a rook: their bishop takes your rook on a1\./);
});
