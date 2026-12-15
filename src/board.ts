import { cellOf, isLightSquare, piecesBySquare, squareAt } from './board-geometry.ts';
import { createElement } from './dom.ts';
import type { BoardMove } from './messages.ts';
import blackBishop from './pieces/bB.svg';
import blackKing from './pieces/bK.svg';
import blackKnight from './pieces/bN.svg';
import blackPawn from './pieces/bP.svg';
import blackQueen from './pieces/bQ.svg';
import blackRook from './pieces/bR.svg';
import whiteBishop from './pieces/wB.svg';
import whiteKing from './pieces/wK.svg';
import whiteKnight from './pieces/wN.svg';
import whitePawn from './pieces/wP.svg';
import whiteQueen from './pieces/wQ.svg';
import whiteRook from './pieces/wR.svg';

export interface BoardPosition {
  fen: string;
  played: BoardMove | null;
  better: BoardMove | null;
  marker: HTMLElement | null;
  description: string;
}

const PIECE_IMAGES: Record<string, string> = {
  wK: whiteKing,
  wQ: whiteQueen,
  wR: whiteRook,
  wB: whiteBishop,
  wN: whiteKnight,
  wP: whitePawn,
  bK: blackKing,
  bQ: blackQueen,
  bR: blackRook,
  bB: blackBishop,
  bN: blackKnight,
  bP: blackPawn,
};

export const kingImage = (color: 'white' | 'black') => (color === 'white' ? whiteKing : blackKing);
export const pieceImage = (piece: string): string | undefined => PIECE_IMAGES[piece];

const SVG_NS = 'http://www.w3.org/2000/svg';
const SLIDE_MS = 180;
const LIGHT_SQUARE = '#e4e8ee';
const DARK_SQUARE = '#8396b0';

export const BOARD_STYLES = `
  .car-board { position: relative; display: grid; grid-template-columns: repeat(8, 1fr); width: min(100%, var(--car-board-size, 100%)); aspect-ratio: 1;
    margin: 0 auto; overflow: hidden; border-radius: 8px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35); user-select: none; }
  .car-square { position: relative; aspect-ratio: 1; }
  .car-square[data-light="true"] { background: ${LIGHT_SQUARE}; color: ${DARK_SQUARE}; }
  .car-square[data-light="false"] { background: ${DARK_SQUARE}; color: ${LIGHT_SQUARE}; }
  .car-square[data-highlight="true"] { background-image: linear-gradient(rgba(246, 196, 69, 0.55), rgba(246, 196, 69, 0.55)); }
  .car-piece { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; }
  .car-coord { position: absolute; font-size: 10px; font-weight: 700; line-height: 1; }
  .car-coord-rank { top: 3px; left: 3px; }
  .car-coord-file { right: 3px; bottom: 3px; }
  .car-board-marker { position: absolute; top: 2px; right: 2px; z-index: 2; }
  .car-arrow { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; fill: rgba(56, 152, 236, 0.85); stroke: rgba(56, 152, 236, 0.85); pointer-events: none; }
`;

function arrow(move: BoardMove, blackAtBottom: boolean) {
  const from = cellOf(move.from, blackAtBottom);
  const to = cellOf(move.to, blackAtBottom);
  const startX = from.column + 0.5;
  const startY = from.row + 0.5;
  const tipX = to.column + 0.5;
  const tipY = to.row + 0.5;
  const length = Math.hypot(tipX - startX, tipY - startY);
  const alongX = (tipX - startX) / length;
  const alongY = (tipY - startY) / length;
  const headLength = 0.45;
  const headHalfWidth = 0.3;
  const baseX = tipX - alongX * headLength;
  const baseY = tipY - alongY * headLength;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'car-arrow');
  svg.setAttribute('viewBox', '0 0 8 8');
  svg.setAttribute('aria-hidden', 'true');
  const shaft = document.createElementNS(SVG_NS, 'line');
  shaft.setAttribute('x1', String(startX + alongX * 0.2));
  shaft.setAttribute('y1', String(startY + alongY * 0.2));
  shaft.setAttribute('x2', String(baseX));
  shaft.setAttribute('y2', String(baseY));
  shaft.setAttribute('stroke-width', '0.16');
  const head = document.createElementNS(SVG_NS, 'polygon');
  head.setAttribute(
    'points',
    [
      [tipX, tipY],
      [baseX - alongY * headHalfWidth, baseY + alongX * headHalfWidth],
      [baseX + alongY * headHalfWidth, baseY - alongX * headHalfWidth],
    ]
      .map((point) => point.join(','))
      .join(' '),
  );
  head.setAttribute('stroke', 'none');
  svg.append(shaft, head);
  return svg;
}

function coordinate(className: string, text: string) {
  const element = createElement('span', `car-coord ${className}`, text);
  element.setAttribute('aria-hidden', 'true');
  return element;
}

export function createBoard(startWithBlackAtBottom: boolean) {
  const element = createElement('div', 'car-board');
  element.setAttribute('role', 'img');
  let blackAtBottom = startWithBlackAtBottom;
  let position: BoardPosition | null = null;

  function slide(piece: HTMLElement, move: BoardMove) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = cellOf(move.from, blackAtBottom);
    const to = cellOf(move.to, blackAtBottom);
    piece.style.zIndex = '2';
    const animation = piece.animate(
      [{ transform: `translate(${(from.column - to.column) * 100}%, ${(from.row - to.row) * 100}%)` }, { transform: 'none' }],
      { duration: SLIDE_MS, easing: 'ease-out' },
    );
    animation.onfinish = () => piece.style.removeProperty('z-index');
  }

  function render(animate = false) {
    if (!position) return;
    const pieces = piecesBySquare(position.fen);
    const highlighted = position.played ? [position.played.from, position.played.to] : [];
    const squares: Element[] = [];
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 8; column++) {
        const square = squareAt({ column, row }, blackAtBottom);
        const cell = createElement('div', 'car-square');
        cell.dataset.light = String(isLightSquare(square));
        if (highlighted.includes(square)) cell.dataset.highlight = 'true';
        const piece = pieces.get(square);
        if (piece) {
          const image = createElement('img', 'car-piece');
          image.src = PIECE_IMAGES[piece];
          image.alt = '';
          image.draggable = false;
          cell.append(image);
          if (animate && position.played && square === position.played.to) slide(image, position.played);
        }
        if (column === 0) cell.append(coordinate('car-coord-rank', square[1]));
        if (row === 7) cell.append(coordinate('car-coord-file', square[0]));
        if (position.marker && square === position.played?.to) {
          const marker = createElement('span', 'car-board-marker');
          marker.append(position.marker);
          cell.append(marker);
        }
        squares.push(cell);
      }
    }
    if (position.better) squares.push(arrow(position.better, blackAtBottom));
    element.replaceChildren(...squares);
    element.setAttribute('aria-label', position.description);
  }

  return {
    element,
    show(next: BoardPosition, animate: boolean) {
      position = next;
      render(animate);
    },
    flip() {
      blackAtBottom = !blackAtBottom;
      render();
    },
  };
}
