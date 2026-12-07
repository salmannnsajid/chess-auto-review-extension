export interface DecodedMove {
  from: string;
  to: string;
  promotion?: string;
}

const TCN_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?{~}(^)[_]@#$,./&-*++=';
const PROMOTION_PIECES = 'qnrbkp';
const FILES = 'abcdefgh';
const BOARD_SQUARES = 64;
const LAST_SQUARE_INDEX = 63;

function squareName(index: number) {
  return `${FILES[index % 8]}${Math.floor(index / 8) + 1}`;
}

export function decodeTcn(moveList: string): DecodedMove[] {
  if (moveList.length % 2 !== 0) throw new Error('Move list has an odd length.');
  const moves: DecodedMove[] = [];
  for (let i = 0; i < moveList.length; i += 2) {
    const from = TCN_ALPHABET.indexOf(moveList[i]);
    let to = TCN_ALPHABET.indexOf(moveList[i + 1]);
    if (from < 0 || from > LAST_SQUARE_INDEX || to < 0) throw new Error('Move list has an unknown move.');
    let promotion: string | undefined;
    if (to > LAST_SQUARE_INDEX) {
      const code = to - BOARD_SQUARES;
      promotion = PROMOTION_PIECES[Math.floor(code / 3)];
      to = from + (from < 16 ? -8 : 8) + (code % 3) - 1;
    }
    moves.push(promotion ? { from: squareName(from), to: squareName(to), promotion } : { from: squareName(from), to: squareName(to) });
  }
  return moves;
}
