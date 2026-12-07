import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';
import type { MoveLabel } from './labels.ts';

interface MaterialTally {
  materialChange: number;
  piecesLost: PieceSymbol[];
  piecesWon: PieceSymbol[];
}

export interface LinePreview extends MaterialTally {
  moves: Move[];
  countedPlies: number;
}

export interface MoveContext {
  played: Move;
  label: MoveLabel;
  best: Move | null;
  winBefore: number;
  winAfter: number;
  mateForMover: number | null;
  mateAgainstMover: number | null;
  bestLine: LinePreview | null;
  replyLine: LinePreview | null;
  sacrificedPiece: PieceSymbol | null;
}

const LINE_PLIES = 6;
const PIECE_NAMES: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const pieceValue = (piece: PieceSymbol) => PIECE_VALUES[piece];
const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const matePhrase = (moves: number) => `mate in ${moves}`;
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const sentences = (...parts: string[]) => parts.filter(Boolean).join(' ');

export function previewLine(fen: string, uciMoves: string[], player: Color): LinePreview | null {
  const chess = new Chess(fen);
  const moves: Move[] = [];
  const running: MaterialTally = { materialChange: 0, piecesLost: [], piecesWon: [] };
  const snapshot = (): MaterialTally => ({ ...running, piecesLost: [...running.piecesLost], piecesWon: [...running.piecesWon] });
  let settled = snapshot();
  let countedPlies = 0;

  for (const uciMove of uciMoves.slice(0, LINE_PLIES)) {
    let move: Move;
    try {
      move = chess.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] });
    } catch {
      break;
    }
    moves.push(move);
    if (move.captured) {
      const value = PIECE_VALUES[move.captured];
      if (move.color === player) {
        running.materialChange += value;
        running.piecesWon.push(move.captured);
      } else {
        running.materialChange -= value;
        running.piecesLost.push(move.captured);
      }
    }
    if (moves.length % 2 === 0) {
      settled = snapshot();
      countedPlies = moves.length;
    }
  }
  if (moves.length === 0) return null;
  return moves.length === 1 ? { moves, countedPlies: 1, ...snapshot() } : { moves, countedPlies, ...settled };
}

const byValue = (first: PieceSymbol, second: PieceSymbol) => PIECE_VALUES[second] - PIECE_VALUES[first];

function cancelEqualTrades(gained: PieceSymbol[], given: PieceSymbol[]) {
  const remainingGiven = [...given];
  const remainingGained = gained.filter((piece) => {
    const match = remainingGiven.findIndex((other) => PIECE_VALUES[other] === PIECE_VALUES[piece]);
    if (match < 0) return true;
    remainingGiven.splice(match, 1);
    return false;
  });
  return { gained: remainingGained.sort(byValue), given: remainingGiven.sort(byValue) };
}

function movesUntilMainLoss(line: LinePreview, player: Color) {
  const counted = line.moves.slice(0, line.countedPlies);
  const [mainLoss] = cancelEqualTrades(line.piecesLost, line.piecesWon).gained;
  const lossIndex = counted.findIndex((move) => move.color !== player && move.captured === mainLoss);
  return counted.slice(0, lossIndex + 1);
}

function checkSuffix(move: Move) {
  if (move.san.endsWith('#')) return ', checkmate';
  if (move.san.endsWith('+')) return ' with check';
  return '';
}

export function describeMoveInLine(move: Move, player: Color) {
  const mine = move.color === player;
  const owner = mine ? 'your' : 'their';
  const victim = mine ? 'their' : 'your';
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const side = move.isKingsideCastle() ? 'kingside' : 'queenside';
    return `${mine ? 'you castle' : 'they castle'} ${side}${checkSuffix(move)}`;
  }
  const piece = `${owner} ${PIECE_NAMES[move.piece]}`;
  let action: string;
  if (move.isEnPassant()) action = `takes ${victim} pawn en passant on ${move.to}`;
  else if (move.captured) action = `takes ${victim} ${PIECE_NAMES[move.captured]} on ${move.to}`;
  else action = `goes to ${move.to}`;
  const promotion = move.promotion ? ` and becomes ${article(PIECE_NAMES[move.promotion])} ${PIECE_NAMES[move.promotion]}` : '';
  return `${piece} ${action}${promotion}${checkSuffix(move)}`;
}

export function describeChoice(move: Move) {
  const check = move.san.endsWith('+') ? ', giving check' : '';
  if (move.isKingsideCastle() || move.isQueensideCastle()) return `castling ${move.isKingsideCastle() ? 'kingside' : 'queenside'}${check}`;
  const piece = PIECE_NAMES[move.piece];
  const promotion = move.promotion ? ` and making ${article(PIECE_NAMES[move.promotion])} ${PIECE_NAMES[move.promotion]}` : '';
  if (move.isEnPassant()) return `taking their pawn en passant with your pawn on ${move.to}${check}`;
  if (move.captured) return `taking their ${PIECE_NAMES[move.captured]} on ${move.to} with your ${piece}${promotion}${check}`;
  return `moving your ${piece} to ${move.to}${promotion}${check}`;
}

const describeLine = (moves: Move[], player: Color) => moves.map((move) => describeMoveInLine(move, player)).join(', then ');

function pieceList(pieces: PieceSymbol[]): string | undefined {
  const names = pieces.map((piece) => `${article(PIECE_NAMES[piece])} ${PIECE_NAMES[piece]}`);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
}

export function materialPhrase(gained: PieceSymbol[], given: PieceSymbol[]) {
  const net = cancelEqualTrades(gained, given);
  const gains = pieceList(net.gained) ?? 'material';
  return net.given.length > 0 ? `${gains} for ${pieceList(net.given)}` : gains;
}

function lineGain(mate: number | null, line: LinePreview) {
  if (mate !== null) return `forces ${matePhrase(mate)}`;
  if (line.materialChange >= 1) return `wins ${materialPhrase(line.piecesWon, line.piecesLost)}`;
  return null;
}

function chancesSentence(context: MoveContext) {
  return `Winning chances: ${Math.round(context.winBefore)}% → ${Math.round(context.winAfter)}%.`;
}

function whatGoesWrong(context: MoveContext) {
  const reply = context.replyLine;
  if (!reply) return '';
  const player = context.played.color;
  if (context.mateAgainstMover !== null) return `It allows ${matePhrase(context.mateAgainstMover)}: ${describeLine(reply.moves, player)}.`;
  if (reply.materialChange <= -1) {
    return `It loses ${materialPhrase(reply.piecesLost, reply.piecesWon)}: ${describeLine(movesUntilMainLoss(reply, player), player)}.`;
  }
  return `Their best answer: ${describeMoveInLine(reply.moves[0], player)}.`;
}

function whatWasBetter(context: MoveContext) {
  if (!context.best) return '';
  const gain = context.bestLine ? lineGain(context.mateForMover, context.bestLine) : null;
  return `Better was ${describeChoice(context.best)}${gain ? `, which ${gain}` : ''}.`;
}

export function explainMove(context: MoveContext): string {
  const { played, label } = context;
  const choice = `${capitalise(describeChoice(played))}${played.san.endsWith('+') ? ',' : ''}`;
  const gain = context.bestLine ? lineGain(context.mateForMover, context.bestLine) : null;
  const best = context.best ? describeChoice(context.best) : null;

  switch (label) {
    case 'Brilliant': {
      const piece = context.sacrificedPiece ? PIECE_NAMES[context.sacrificedPiece] : 'piece';
      const mate = context.mateForMover;
      const mateLine = mate !== null && context.bestLine ? describeLine(context.bestLine.moves.slice(1), played.color) : '';
      return mate !== null && mateLine
        ? `${choice} is brilliant! You give up your ${piece}, and it forces ${matePhrase(mate)}: ${mateLine}.`
        : `${choice} is brilliant! You give up your ${piece}, and no other move keeps you on top.`;
    }
    case 'Great':
      return `${choice} is a great move, the only one that keeps your position.`;
    case 'Best':
      if (played.san.endsWith('#')) return `${choice} is checkmate.`;
      return gain ? `${choice} is the best move. It ${gain}.` : `${choice} is the best move.`;
    case 'Excellent':
      return best ? `${choice} is excellent, nearly as strong as ${best}.` : `${choice} is excellent.`;
    case 'Good':
      return best ? `${choice} is good, but ${best} was a little stronger.` : `${choice} is good.`;
    case 'Miss':
      return sentences(`${choice} misses a chance to punish your opponent's mistake.`, whatWasBetter(context), chancesSentence(context));
    default:
      return sentences(`${choice} is ${article(label)} ${label.toLowerCase()}.`, whatGoesWrong(context), whatWasBetter(context), chancesSentence(context));
  }
}
