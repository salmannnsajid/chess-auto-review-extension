import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { formatScore, playGame, positionsToRecheck, summariseGame, type PositionEvaluation } from '../src/review.ts';

const cp = (value: number, bestMove: string | null, second: number | null = null, line: string[] = bestMove ? [bestMove] : []): PositionEvaluation => ({
  score: { kind: 'cp', value },
  secondScore: second === null ? null : { kind: 'cp', value: second },
  bestMove,
  line,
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

test('labels every move by its drop, counts the labels and gives the best move only for non-best moves', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(30, 'e2e4', 20), cp(-30, 'c7c5', -40), cp(500, 'g1f3')], 'Alice', 'Bob');
  assert.deepEqual(
    summary.moves.map(({ moveNumber, isWhiteMove, san, label, bestMove }) => ({ moveNumber, isWhiteMove, san, label, bestMove })),
    [
      { moveNumber: 1, isWhiteMove: true, san: 'e4', label: 'Best', bestMove: null },
      { moveNumber: 1, isWhiteMove: false, san: 'e5', label: 'Blunder', bestMove: 'Moving your pawn to c5' },
    ],
  );
  assert.equal(summary.white.counts.Best, 1);
  assert.equal(summary.black.counts.Blunder, 1);
  assert.equal(summary.black.counts.Best, 0);
  assert.equal(summary.black.name, 'Bob');
});

test('gives the board the start position, each position, the played squares and a better move only when one exists', () => {
  const game = playGame('mC0K');
  const summary = summariseGame(game, [cp(30, 'e2e4'), cp(-30, 'c7c5'), cp(500, 'g1f3')], 'Alice', 'Bob');
  assert.equal(summary.startFen, game.fens[0]);
  assert.equal(summary.startEval, '+0.30');
  assert.ok(summary.startWhiteWin > 50);
  assert.equal(summary.moves[1].fenAfter, game.fens[2]);
  assert.deepEqual(summary.moves[1].played, { from: 'e7', to: 'e5' });
  assert.deepEqual(summary.moves[1].better, { from: 'c7', to: 'c5' });
  assert.equal(summary.moves[0].better, null);
});

test('shows a trade that Stockfish scores as a blunder with its eval, best move and line, not a made-up reason', () => {
  const before = 'r1b1kb1r/pp1np1pp/2p1pn2/q5B1/8/2NB4/PPP2PPP/R2QK1NR w KQkq - 3 10';
  const chess = new Chess(before);
  const game = { fens: [before], moves: [chess.move('Bxf6')] };
  game.fens.push(chess.fen());
  const [move] = summariseGame(game, [cp(48, 'g1f3'), cp(204, 'e7f6', null, ['e7f6', 'a2a3', 'd7b6'])], 'Alice', 'Bob').moves;
  assert.equal(move.label, 'Blunder');
  assert.equal(move.evalAfter, '-2.04');
  assert.ok(move.whiteWinAfter > 30 && move.whiteWinAfter < 35);
  assert.equal(move.bestMove, 'Moving your knight to f3');
  assert.deepEqual(
    move.line.map(({ san, played }) => ({ san, played })),
    [
      { san: 'exf6', played: { from: 'e7', to: 'f6' } },
      { san: 'a3', played: { from: 'a2', to: 'a3' } },
      { san: 'Nb6', played: { from: 'd7', to: 'b6' } },
    ],
  );
  assert.equal(move.line[2].fenAfter.split(' ')[0], 'r1b1kb1r/pp4pp/1np1pp2/q7/8/P1NB4/1PP2PPP/R2QK1NR');
});

test('writes scores from White’s side, as pawns or moves to mate', () => {
  const whiteToMove = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const blackToMove = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  assert.equal(formatScore({ kind: 'cp', value: 0 }, whiteToMove), '0.00');
  assert.equal(formatScore({ kind: 'cp', value: 35 }, blackToMove), '-0.35');
  assert.equal(formatScore({ kind: 'mate', value: 3 }, whiteToMove), '#3');
  assert.equal(formatScore({ kind: 'mate', value: 3 }, blackToMove), '#-3');
  assert.equal(formatScore({ kind: 'mate', value: -2 }, blackToMove), '#2');
  assert.equal(formatScore({ kind: 'mate', value: 0 }, blackToMove), 'Checkmate');
});

test('keeps the whole engine line, each move with the position after it', () => {
  const game = playGame('mC');
  const line = ['e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8e7'];
  const [move] = summariseGame(game, [cp(30, 'e2e4'), cp(-30, 'e7e5', null, line)], 'Alice', 'Bob').moves;
  assert.deepEqual(
    move.line.map((lineMove) => lineMove.san),
    ['e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Be7'],
  );
  assert.equal(move.line[0].fenAfter, 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2');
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
});

test('re-checks a sacrifice deeper only when it is close to the top move without being it', () => {
  const before = '6k1/2Q2pb1/4p1p1/3pP2p/3P2N1/7P/1r2qPP1/R5K1 w - - 2 35';
  const chess = new Chess(before);
  const game = { fens: [before], moves: [chess.move('Ra7')] };
  game.fens.push(chess.fen());
  assert.deepEqual(positionsToRecheck(game, [cp(609, 'a1a8', 507), cp(-474, 'e2e1')]), [0, 1]);
  assert.deepEqual(positionsToRecheck(game, [cp(609, 'a1a7', 507), cp(-609, 'e2e1')]), []);
  assert.deepEqual(positionsToRecheck(game, [cp(609, 'a1a8', 507), cp(-50, 'e2e1')]), []);
});
