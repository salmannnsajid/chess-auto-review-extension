import type { Move, PieceSymbol } from 'chess.js';

export const PIECE_NAMES: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function describeChoice(move: Move) {
  const check = move.san.endsWith('+') ? ', giving check' : '';
  if (move.isKingsideCastle() || move.isQueensideCastle()) return `castling ${move.isKingsideCastle() ? 'kingside' : 'queenside'}${check}`;
  const piece = PIECE_NAMES[move.piece];
  const promotion = move.promotion ? ` and making ${article(PIECE_NAMES[move.promotion])} ${PIECE_NAMES[move.promotion]}` : '';
  if (move.isEnPassant()) return `taking their pawn en passant with your pawn on ${move.to}${check}`;
  if (move.captured) return `taking their ${PIECE_NAMES[move.captured]} on ${move.to} with your ${piece}${promotion}${check}`;
  return `moving your ${piece} to ${move.to}${promotion}${check}`;
}
