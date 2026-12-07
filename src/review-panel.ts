import { createElement } from './dom.ts';
import { MOVE_LABELS, type MoveLabel } from './labels.ts';
import type { PlayerSummary, ReviewedMove, StockfishReview } from './messages.ts';

type Side = 'white' | 'black';

const LABEL_BADGES: Record<MoveLabel, { symbol: string; color: string }> = {
  Brilliant: { symbol: '!!', color: '#1baca6' },
  Great: { symbol: '!', color: '#5b8bb0' },
  Best: { symbol: '★', color: '#81b64c' },
  Excellent: { symbol: '✓', color: '#96bc4b' },
  Good: { symbol: '+', color: '#8aa57c' },
  Inaccuracy: { symbol: '?!', color: '#e8b53a' },
  Mistake: { symbol: '?', color: '#f0913d' },
  Miss: { symbol: '✕', color: '#e2604a' },
  Blunder: { symbol: '??', color: '#c93430' },
};

const BADGE_COLORS = MOVE_LABELS.map((label) => `.car-badge[data-label="${label}"] { background: ${LABEL_BADGES[label].color}; }`).join('\n');

const HIGHLIGHTED_LABELS: readonly MoveLabel[] = ['Brilliant', 'Great', 'Blunder'];

const MOVE_HIGHLIGHTS = HIGHLIGHTED_LABELS.map((label) => {
  const color = LABEL_BADGES[label].color;
  return `.car-move[data-label="${label}"] { background: color-mix(in srgb, ${color} 18%, transparent); }
  .car-move[data-label="${label}"]:hover { background: color-mix(in srgb, ${color} 26%, transparent); }
  .car-move[data-label="${label}"][aria-expanded="true"] { background: color-mix(in srgb, ${color} 32%, transparent); box-shadow: inset 0 0 0 1px ${color}; }
  .car-move[data-label="${label}"] .car-san { color: color-mix(in srgb, ${color} 55%, #fff); }`;
}).join('\n');

const REVIEW_STYLES = `
  .car-review { --car-middle: 108px; position: fixed; inset: 0 0 0 auto; z-index: 2147483000; width: min(420px, 100vw); height: 100vh; max-height: none;
    margin: 0; padding: 0; overflow: clip; border: none; border-left: 1px solid #3a3835; border-radius: 0; background: #262421; color: #e8e6e3;
    font: 14px/1.45 system-ui, sans-serif; box-shadow: -12px 0 40px rgba(0, 0, 0, 0.45); }
  .car-review[open] { display: flex; flex-direction: column; animation: car-slide-in 0.2s ease-out; }
  @keyframes car-slide-in { from { opacity: 0; transform: translateX(32px); } }
  .car-review-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 22px; border-bottom: 1px solid #3a3835; }
  .car-review-title { margin: 0; color: #fff; font-size: 19px; font-weight: 700; letter-spacing: -0.01em; }
  .car-review-subtitle { margin: 2px 0 0; color: #a7a6a2; font-size: 12px; }
  .car-review-close { flex: none; width: 34px; height: 34px; border: none; border-radius: 50%; background: #34322f; color: #d0cfcc; font-size: 20px; line-height: 1; cursor: pointer; }
  .car-review-close:hover { background: #45423e; color: #fff; }
  .car-review-body { display: grid; gap: 16px; padding: 16px 16px 22px; overflow-y: auto; }
  .car-players { display: grid; grid-template-columns: minmax(0, 1fr) var(--car-middle) minmax(0, 1fr); align-items: stretch; }
  .car-player { display: grid; gap: 2px; min-width: 0; padding: 10px 12px; border-radius: 12px; text-align: center; }
  .car-player[data-side="white"] { background: #f4f3f0; color: #262421; border: 1px solid #f4f3f0; }
  .car-player[data-side="black"] { background: #161513; color: #fff; border: 1px solid #3a3835; }
  .car-player-name { margin: 0; overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .car-accuracy { margin: 0; font-size: 24px; font-weight: 800; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .car-players-caption { align-self: center; color: #8b8987; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-align: center; text-transform: uppercase; }
  .car-section { display: grid; gap: 8px; }
  .car-section-title { margin: 0; color: #a7a6a2; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }
  .car-card { padding: 4px 0; border-radius: 14px; background: #1f1d1a; }
  .car-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .car-table col.car-middle { width: var(--car-middle); }
  .car-table tbody tr:hover { background: #2a2825; }
  .car-table td, .car-table tbody th { padding: 5px 8px; vertical-align: middle; }
  .car-table tbody th { padding-inline: 4px; font-weight: 500; text-align: center; }
  .car-table td { text-align: center; }
  .car-labels td { color: #fff; font-size: 15px; font-weight: 700; }
  .car-label-name { display: flex; align-items: center; gap: 6px; width: min(100px, 100%); margin: 0 auto; font-size: 13px; text-align: left; }
  .car-badge { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%;
    color: #fff; font-size: 11px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35); }
  .car-move-number { color: #8b8987; font-size: 12px; font-weight: 600; }
  .car-moves td { padding-block: 1px; }
  .car-move { display: grid; grid-template-columns: 20px 1fr; align-items: center; column-gap: 8px; width: min(116px, 100%); margin: 0 auto; padding: 4px 8px;
    border: none; border-radius: 8px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .car-move:hover { background: #34322f; }
  .car-move[aria-expanded="true"] { background: #3a3835; box-shadow: inset 0 0 0 1px #57544f; }
  .car-san { color: #fff; font-weight: 600; white-space: nowrap; }
  .car-moves tbody tr.car-detail-row:hover { background: none; }
  .car-detail-row td { padding: 4px 8px 8px; text-align: left; }
  .car-detail { display: grid; gap: 6px; padding: 12px 14px; border-radius: 10px; background: #2c2a27; }
  .car-detail-title { display: flex; align-items: center; gap: 8px; margin: 0; color: #fff; font-weight: 700; }
  .car-detail-label { color: #a7a6a2; font-weight: 500; }
  .car-detail-text { margin: 0; color: #d6d4d1; }
  .car-review-note { margin: 0; color: #8b8987; font-size: 12px; text-align: center; }
  .car-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .car-review :focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) {
    .car-review[open] { animation: none; }
  }
  ${BADGE_COLORS}
  ${MOVE_HIGHLIGHTS}
`;

const formatAccuracy = (accuracy: number | null) => (accuracy === null ? '–' : accuracy.toFixed(1));

function badge(label: MoveLabel) {
  const element = createElement('span', 'car-badge', LABEL_BADGES[label].symbol);
  element.dataset.label = label;
  element.title = label;
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function headerCell(text: string, scope: 'col' | 'row') {
  const cell = createElement('th', undefined, text);
  cell.scope = scope;
  return cell;
}

function countCell(count: number) {
  return createElement('td', undefined, String(count));
}

function playerCard(player: PlayerSummary, side: Side) {
  const card = createElement('div', 'car-player');
  card.dataset.side = side;
  const name = createElement('p', 'car-player-name');
  name.title = player.name;
  name.append(createElement('span', 'car-sr-only', side === 'white' ? 'White: ' : 'Black: '), player.name);
  const accuracy = createElement('p', 'car-accuracy', formatAccuracy(player.accuracy));
  accuracy.append(createElement('span', 'car-sr-only', ' accuracy'));
  card.append(name, accuracy);
  return card;
}

function threeColumnTable(className: string, middleHeading: string, white: PlayerSummary, black: PlayerSummary) {
  const table = createElement('table', `car-table ${className}`);
  const columns = createElement('colgroup');
  columns.append(createElement('col'), createElement('col', 'car-middle'), createElement('col'));
  const head = createElement('thead', 'car-sr-only');
  const headRow = createElement('tr');
  headRow.append(headerCell(white.name, 'col'), headerCell(middleHeading, 'col'), headerCell(black.name, 'col'));
  head.append(headRow);
  const body = createElement('tbody');
  table.append(columns, head, body);
  return { table, body };
}

function labelsTable(white: PlayerSummary, black: PlayerSummary) {
  const { table, body } = threeColumnTable('car-labels', 'Move type', white, black);
  for (const label of MOVE_LABELS.filter((moveLabel) => white.counts[moveLabel] + black.counts[moveLabel] > 0)) {
    const row = createElement('tr');
    const name = headerCell('', 'row');
    const nameContent = createElement('span', 'car-label-name');
    nameContent.append(badge(label), label);
    name.append(nameContent);
    row.append(countCell(white.counts[label]), name, countCell(black.counts[label]));
    body.append(row);
  }
  return table;
}

const moveName = (move: ReviewedMove) => `${move.moveNumber}${move.isWhiteMove ? '.' : '...'} ${move.san}`;

function moveDetail(move: ReviewedMove) {
  const detail = createElement('div', 'car-detail');
  const title = createElement('p', 'car-detail-title');
  title.append(badge(move.label), moveName(move), createElement('span', 'car-detail-label', move.label));
  detail.append(title, createElement('p', 'car-detail-text', move.explanation));
  return detail;
}

function movesTable(moves: ReviewedMove[], white: PlayerSummary, black: PlayerSummary) {
  let openButton: HTMLButtonElement | null = null;

  function moveCell(move: ReviewedMove | undefined, detailRow: HTMLTableRowElement) {
    const cell = createElement('td');
    if (!move) return cell;
    const button = createElement('button', 'car-move');
    button.dataset.label = move.label;
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', detailRow.id);
    button.append(badge(move.label), createElement('span', 'car-san', move.san), createElement('span', 'car-sr-only', `, ${move.label}`));
    button.onclick = () => {
      const closing = openButton === button;
      if (openButton) {
        openButton.setAttribute('aria-expanded', 'false');
        const openRow = table.querySelector<HTMLTableRowElement>(`#${openButton.getAttribute('aria-controls')}`);
        if (openRow) openRow.hidden = true;
      }
      openButton = closing ? null : button;
      if (closing) return;
      button.setAttribute('aria-expanded', 'true');
      detailRow.firstElementChild?.replaceChildren(moveDetail(move));
      detailRow.hidden = false;
    };
    cell.append(button);
    return cell;
  }

  const turns = new Map<number, { white?: ReviewedMove; black?: ReviewedMove }>();
  for (const move of moves) {
    const turn = turns.get(move.moveNumber) ?? {};
    turn[move.isWhiteMove ? 'white' : 'black'] = move;
    turns.set(move.moveNumber, turn);
  }

  const { table, body } = threeColumnTable('car-moves', 'Move', white, black);
  for (const [moveNumber, turn] of turns) {
    const detailRow = createElement('tr', 'car-detail-row');
    detailRow.id = `car-move-detail-${moveNumber}`;
    detailRow.hidden = true;
    const detailCell = createElement('td');
    detailCell.colSpan = 3;
    detailRow.append(detailCell);

    const row = createElement('tr');
    const number = headerCell('', 'row');
    number.append(createElement('span', 'car-move-number', String(moveNumber)));
    row.append(moveCell(turn.white, detailRow), number, moveCell(turn.black, detailRow));
    body.append(row, detailRow);
  }
  return table;
}

function section(title: string, content: HTMLElement) {
  const wrapper = createElement('section', 'car-section');
  const card = createElement('div', 'car-card');
  card.append(content);
  wrapper.append(createElement('h3', 'car-section-title', title), card);
  return wrapper;
}

export function openReviewPanel(review: StockfishReview) {
  const style = createElement('style');
  style.textContent = REVIEW_STYLES;
  document.head.append(style);

  const dialog = createElement('dialog', 'car-review');
  dialog.setAttribute('aria-labelledby', 'car-review-title');

  const header = createElement('div', 'car-review-header');
  const heading = createElement('div');
  const title = createElement('h2', 'car-review-title', 'Game review');
  title.id = 'car-review-title';
  heading.append(title, createElement('p', 'car-review-subtitle', 'Analysed by Stockfish in your browser'));
  const close = createElement('button', 'car-review-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close review');
  close.onclick = () => dialog.close();
  header.append(heading, close);

  const players = createElement('div', 'car-players');
  const caption = createElement('span', 'car-players-caption', 'Accuracy');
  caption.setAttribute('aria-hidden', 'true');
  players.append(playerCard(review.white, 'white'), caption, playerCard(review.black, 'black'));

  const body = createElement('div', 'car-review-body');
  body.append(
    players,
    section('Move types', labelsTable(review.white, review.black)),
    section('Moves · click a move to see why', movesTable(review.moves, review.white, review.black)),
    createElement(
      'p',
      'car-review-note',
      "Accuracy is worked out the way Lichess does it, and moves are labelled by how much they change each player's winning chances. Results can differ from Chess.com's Game Review.",
    ),
  );

  dialog.append(header, body);
  const returnFocus = document.activeElement;
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    style.remove();
    if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
  });
  document.body.append(dialog);
  dialog.show();
  close.focus();
  return dialog;
}
