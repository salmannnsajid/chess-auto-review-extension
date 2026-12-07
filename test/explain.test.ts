import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess, type Move } from 'chess.js';
import { describeChoice, describeMoveInLine, explainMove, materialPhrase, previewLine, type MoveContext } from '../src/explain.ts';

const QUEEN_ATTACK = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

const play = (fen: string, san: string): { move: Move; fenAfter: string } => {
  const chess = new Chess(fen);
  const move = chess.move(san);
  return { move, fenAfter: chess.fen() };
};

const context = (overrides: Partial<MoveContext> & Pick<MoveContext, 'played'>): MoveContext => ({
  label: 'Best',
  best: null,
  winBefore: 50,
  winAfter: 50,
  mateForMover: null,
  mateAgainstMover: null,
  bestLine: null,
  replyLine: null,
  sacrificedPiece: null,
  ...overrides,
});

test('describes moves in a line from the player’s point of view', () => {
  assert.equal(describeMoveInLine(play(QUEEN_ATTACK, 'Nf6').move, 'b'), 'your knight goes to f6');
  assert.equal(describeMoveInLine(play('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#').move, 'b'), 'their queen takes your pawn on f7, checkmate');
  assert.equal(describeMoveInLine(play('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Bxf7+').move, 'w'), 'your bishop takes their pawn on f7 with check');
  assert.equal(describeMoveInLine(play('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O').move, 'b'), 'they castle kingside');
  assert.equal(describeMoveInLine(play('8/1P6/8/8/8/8/6k1/4K3 w - - 0 1', 'b8=Q').move, 'w'), 'your pawn goes to b8 and becomes a queen');
  assert.equal(describeMoveInLine(play('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3', 'exf6').move, 'w'), 'your pawn takes their pawn en passant on f6');
});

test('describes a chosen move as an action', () => {
  assert.equal(describeChoice(play(QUEEN_ATTACK, 'Nf6').move), 'moving your knight to f6');
  assert.equal(describeChoice(play(QUEEN_ATTACK, 'g6').move), 'moving your pawn to g6');
  assert.equal(describeChoice(play('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Bxf7+').move), 'taking their pawn on f7 with your bishop, giving check');
  assert.equal(describeChoice(play('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O').move), 'castling kingside');
  assert.equal(describeChoice(play('8/1P6/8/8/8/8/6k1/4K3 w - - 0 1', 'b8=Q').move), 'moving your pawn to b8 and making a queen');
});

test('counts material only once an exchange is complete', () => {
  const line = previewLine('rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', ['f3e5', 'd6e5'], 'w');
  assert.equal(line?.materialChange, -2);
  assert.deepEqual(line?.piecesLost, ['n']);
  assert.deepEqual(line?.piecesWon, ['p']);
});

test('stops at the first move it cannot play and returns nothing for an empty line', () => {
  assert.equal(previewLine(QUEEN_ATTACK, ['g8f6', 'a1a8'], 'b')?.moves.length, 1);
  assert.equal(previewLine(QUEEN_ATTACK, [], 'b'), null);
});

test('describes material as what was won for what was given', () => {
  assert.equal(materialPhrase(['n'], []), 'a knight');
  assert.equal(materialPhrase(['q', 'n'], ['q', 'p']), 'a knight for a pawn');
  assert.equal(materialPhrase(['r', 'p'], ['b']), 'a rook and a pawn for a bishop');
  assert.equal(materialPhrase(['r'], ['n', 'p']), 'a rook for a knight and a pawn');
});

test('explains a blunder that allows mate in plain words', () => {
  const { move, fenAfter } = play(QUEEN_ATTACK, 'Nf6');
  const text = explainMove(
    context({
      played: move,
      label: 'Blunder',
      best: play(QUEEN_ATTACK, 'Qe7').move,
      winBefore: 52,
      winAfter: 0,
      mateAgainstMover: 1,
      replyLine: previewLine(fenAfter, ['h5f7'], 'b'),
      bestLine: previewLine(QUEEN_ATTACK, ['d8e7', 'b1c3'], 'b'),
    }),
  );
  assert.equal(
    text,
    'Moving your knight to f6 is a blunder. It allows mate in 1: their queen takes your pawn on f7, checkmate. Better was moving your queen to e7. Winning chances: 52% → 0%.',
  );
});

test('explains a mistake that loses material and a better move that wins some', () => {
  const start = 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3';
  const { move, fenAfter } = play(start, 'Nxe5');
  const text = explainMove(
    context({ played: move, label: 'Mistake', best: play(start, 'd4').move, winBefore: 55, winAfter: 40, replyLine: previewLine(fenAfter, ['d6e5'], 'w') }),
  );
  assert.equal(
    text,
    'Taking their pawn on e5 with your knight is a mistake. It loses a knight: their pawn takes your knight on e5. Better was moving your pawn to d4. Winning chances: 55% → 40%.',
  );
});

test('explains the best, brilliant, great, excellent and good moves', () => {
  const winsPawn = previewLine('rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', ['f3e5', 'g8f6', 'e5f3'], 'w');
  const best = play('rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'Nxe5').move;
  assert.equal(
    explainMove(context({ played: best, bestLine: winsPawn })),
    'Taking their pawn on e5 with your knight is the best move. It wins a pawn.',
  );
  const mate = play('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#').move;
  assert.equal(explainMove(context({ played: mate })), 'Taking their pawn on f7 with your queen is checkmate.');
  const queenOffer = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  const bishopSacrifice = play(queenOffer, 'Bxf7+').move;
  assert.match(
    explainMove(context({ played: bishopSacrifice, label: 'Brilliant', sacrificedPiece: 'b', mateForMover: 3, bestLine: previewLine(queenOffer, ['c4f7', 'e8f7'], 'w') })),
    /^Taking their pawn on f7 with your bishop, giving check, is brilliant! You give up your bishop, and it forces mate in 3: their king takes your bishop on f7\.$/,
  );
  const nf3 = play('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nf3').move;
  const nc3 = play('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nc3').move;
  assert.equal(explainMove(context({ played: nf3, label: 'Great' })), 'Moving your knight to f3 is a great move, the only one that keeps your position.');
  assert.equal(explainMove(context({ played: nf3, label: 'Brilliant', sacrificedPiece: 'n' })), 'Moving your knight to f3 is brilliant! You give up your knight, and no other move keeps you on top.');
  assert.equal(explainMove(context({ played: nc3, label: 'Excellent', best: nf3 })), 'Moving your knight to c3 is excellent, nearly as strong as moving your knight to f3.');
  assert.equal(explainMove(context({ played: nc3, label: 'Good', best: nf3 })), 'Moving your knight to c3 is good, but moving your knight to f3 was a little stronger.');
});

test('gives only the first reply when nothing is won or lost', () => {
  const start = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';
  const quiet = play(start, 'Bc5');
  const quietText = explainMove(
    context({
      played: quiet.move,
      label: 'Inaccuracy',
      best: play(start, 'Nf6').move,
      replyLine: previewLine(quiet.fenAfter, ['c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4'], 'b'),
      bestLine: previewLine(start, ['g8f6', 'd2d3', 'f8c5', 'c2c3', 'd7d6', 'e1g1'], 'b'),
    }),
  );
  assert.equal(quietText, 'Moving your bishop to c5 is an inaccuracy. Their best answer: their pawn goes to c3. Better was moving your knight to f6. Winning chances: 50% → 50%.');
});

test('explains a miss as letting the opponent off the hook', () => {
  const start = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  const text = explainMove(
    context({ played: play(start, 'd3').move, label: 'Miss', best: play(start, 'Ng5').move, winBefore: 80, winAfter: 55 }),
  );
  assert.equal(
    text,
    "Moving your pawn to d3 misses a chance to punish your opponent's mistake. Better was moving your knight to g5. Winning chances: 80% → 55%.",
  );
});

test('a loss story stops at the capture of the piece that is really lost, skipping later equal trades', () => {
  const { move: played, fenAfter } = play('3qk3/8/1p4n1/2p5/3P4/8/1B6/3QK3 b - - 0 1', 'Ne5');
  const reply = previewLine(fenAfter, ['d4c5', 'e8f7', 'b2e5', 'd8d1', 'e1d1', 'b6c5'], 'b');
  assert.equal(reply?.moves.length, 6);
  assert.equal(
    explainMove(context({ played, label: 'Blunder', replyLine: reply })).split('. ')[1],
    'It loses a knight: their pawn takes your pawn on c5, then your king goes to f7, then their bishop takes your knight on e5',
  );
});
