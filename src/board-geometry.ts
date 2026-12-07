export interface Cell {
  column: number;
  row: number;
}

const FILES = 'abcdefgh';

export function piecesBySquare(fen: string): Map<string, string> {
  const pieces = new Map<string, string>();
  const ranks = fen.split(' ')[0].split('/');
  ranks.forEach((rankText, rankIndex) => {
    const rank = 8 - rankIndex;
    let file = 0;
    for (const symbol of rankText) {
      if (/\d/.test(symbol)) {
        file += Number(symbol);
        continue;
      }
      const color = symbol === symbol.toUpperCase() ? 'w' : 'b';
      pieces.set(`${FILES[file]}${rank}`, `${color}${symbol.toUpperCase()}`);
      file++;
    }
  });
  return pieces;
}

export function cellOf(square: string, blackAtBottom: boolean): Cell {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]);
  return blackAtBottom ? { column: 7 - file, row: rank - 1 } : { column: file, row: 8 - rank };
}

export function squareAt({ column, row }: Cell, blackAtBottom: boolean): string {
  return blackAtBottom ? `${FILES[7 - column]}${row + 1}` : `${FILES[column]}${8 - row}`;
}

export const isLightSquare = (square: string) => (FILES.indexOf(square[0]) + Number(square[1])) % 2 === 0;
