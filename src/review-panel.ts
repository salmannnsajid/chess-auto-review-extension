import { BOARD_STYLES, createBoard, kingImage } from './board.ts';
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
  .car-review { --car-middle: 108px; --car-review-width: 380px;
    --car-board-size: max(240px, min(860px, calc(100vh - 208px), calc(100vw - 474px)));
    position: fixed; inset: 0; z-index: 2147483000; width: fit-content; height: calc(var(--car-board-size) + 176px); max-width: calc(100vw - 32px); max-height: calc(100vh - 32px);
    margin: auto; padding: 0; overflow: clip; border: 1px solid #3a3835; border-radius: 16px; background: #262421; color: #e8e6e3;
    font: 14px/1.45 system-ui, sans-serif; box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6); }
  .car-review::backdrop { background: rgba(0, 0, 0, 0.6); }
  .car-review[open] { display: flex; flex-direction: column; animation: car-pop-in 0.18s ease-out; }
  @keyframes car-pop-in { from { opacity: 0; transform: scale(0.98); } }
  .car-review-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 20px; border-bottom: 1px solid #3a3835; }
  .car-review-heading { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .car-review-title { margin: 0; color: #fff; font-size: 17px; font-weight: 700; letter-spacing: -0.01em; white-space: nowrap; }
  .car-review-subtitle { margin: 0; overflow: hidden; color: #a7a6a2; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
  .car-review-actions { display: flex; flex: none; gap: 8px; }
  .car-review-button { display: grid; flex: none; place-items: center; width: 34px; height: 34px; padding: 0; border: none; border-radius: 50%; background: #34322f; color: #d0cfcc; font-size: 20px; line-height: 1; cursor: pointer; }
  .car-review-button:hover { background: #45423e; color: #fff; }
  .car-review-minimize::before { content: ''; width: 12px; height: 2px; border-radius: 1px; background: currentColor; }
  .car-review[data-minimized="true"] .car-review-minimize::before { width: 7px; height: 7px; border: solid currentColor; border-width: 2px 2px 0 0; border-radius: 0;
    background: none; transform: translateY(2px) rotate(-45deg); }
  body:has(.car-review[open]) .car-panel { display: none; }
  .car-review[data-minimized="true"] { inset: auto 16px 16px auto; width: auto; height: auto; border-radius: 14px; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5); }
  .car-review[data-minimized="true"] .car-review-header { padding: 10px 10px 10px 18px; border-bottom: none; }
  .car-review[data-minimized="true"] .car-review-title { font-size: 15px; }
  .car-review[data-minimized="true"] .car-review-subtitle,
  .car-review[data-minimized="true"] .car-review-body { display: none; }
  .car-review-body { display: grid; flex: 1; grid-template-columns: var(--car-board-size) var(--car-review-width); gap: 20px; min-height: 0; padding: 16px 20px; }
  .car-board-section { display: grid; align-content: start; gap: 12px; }
  .car-review-details { display: grid; align-content: start; gap: 16px; min-height: 0; overflow-y: auto; }
  @media (max-width: 860px) {
    .car-review { --car-board-size: min(calc(100vw - 74px), calc(100vh - 240px)); width: calc(100vw - 32px); height: calc(100vh - 32px); }
    .car-review-body { grid-template-columns: minmax(0, 1fr); overflow-y: auto; }
    .car-review-details { overflow: visible; }
  }
  .car-board-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px; min-height: 30px; }
  .car-board-player { display: flex; flex: 1 1 140px; align-items: center; gap: 10px; min-width: 0; margin: 0; overflow: hidden; color: #fff; font-size: 14px; font-weight: 600; white-space: nowrap; }
  .car-board-avatar { display: grid; flex: none; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: #ebe9e5;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35), inset 0 -2px 0 rgba(0, 0, 0, 0.08); }
  .car-board-avatar img { width: 22px; height: 22px; }
  .car-board-player[data-side="white"] .car-board-avatar { background: #45423e; }
  .car-board-name { overflow: hidden; text-overflow: ellipsis; }
  .car-board-status { display: flex; flex: none; align-items: center; gap: 8px; max-width: 45%; margin: 0 4px 0 0; overflow: hidden; color: #fff; font-weight: 600; white-space: nowrap; }
  .car-board-button { display: grid; flex: none; place-items: center; min-width: 30px; height: 30px; padding: 0 10px; border: none; border-radius: 8px;
    background: #34322f; color: #d0cfcc; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
  .car-board-button:hover { background: #45423e; color: #fff; }
  .car-board-button[aria-disabled="true"] { opacity: 0.4; cursor: default; }
  .car-board-button[aria-disabled="true"]:hover { background: #34322f; color: #d0cfcc; }
  .car-board-step { padding: 0; }
  .car-board-step::before { content: ''; width: 7px; height: 7px; border: solid currentColor; border-width: 2px 2px 0 0; }
  .car-board-previous::before { transform: translateX(2px) rotate(225deg); }
  .car-board-next::before { transform: translateX(-2px) rotate(45deg); }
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
  .car-count-button { min-width: 40px; padding: 2px 10px; border: none; border-radius: 8px; background: none; color: inherit; font: inherit; cursor: pointer; }
  .car-count-button:hover { background: #3a3835; }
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
  @media (max-width: 520px) {
    .car-review { --car-middle: 76px; --car-board-size: min(calc(100vw - 58px), calc(100vh - 240px)); }
    .car-review-body { padding: 16px 12px; }
    .car-review-subtitle { display: none; }
    .car-players { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px; }
    .car-players-caption { grid-area: 1 / 1 / 2 / -1; }
  }
  ${BOARD_STYLES}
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

function countCell(count: number, playerName: string, label: MoveLabel, onJump: () => void) {
  const cell = createElement('td');
  if (count === 0) {
    cell.textContent = '0';
    return cell;
  }
  const button = createElement('button', 'car-count-button', String(count));
  button.type = 'button';
  button.setAttribute('aria-label', `${count} ${label}: go to ${playerName}'s next ${label} move`);
  button.onclick = onJump;
  cell.append(button);
  return cell;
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

function labelsTable(white: PlayerSummary, black: PlayerSummary, onJump: (side: Side, label: MoveLabel) => void) {
  const { table, body } = threeColumnTable('car-labels', 'Move type', white, black);
  for (const label of MOVE_LABELS.filter((moveLabel) => white.counts[moveLabel] + black.counts[moveLabel] > 0)) {
    const row = createElement('tr');
    const name = headerCell('', 'row');
    const nameContent = createElement('span', 'car-label-name');
    nameContent.append(badge(label), label);
    name.append(nameContent);
    row.append(
      countCell(white.counts[label], white.name, label, () => onJump('white', label)),
      name,
      countCell(black.counts[label], black.name, label, () => onJump('black', label)),
    );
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

function movesTable(moves: ReviewedMove[], white: PlayerSummary, black: PlayerSummary, onOpen: (ply: number) => void) {
  const buttons: HTMLButtonElement[] = [];
  const detailRows: HTMLTableRowElement[] = [];
  let openPly: number | null = null;

  function close() {
    if (openPly === null) return;
    buttons[openPly].setAttribute('aria-expanded', 'false');
    detailRows[openPly].hidden = true;
    openPly = null;
  }

  function open(ply: number) {
    close();
    buttons[ply].setAttribute('aria-expanded', 'true');
    detailRows[ply].firstElementChild?.replaceChildren(moveDetail(moves[ply]));
    detailRows[ply].hidden = false;
    openPly = ply;
    return { button: buttons[ply], detailRow: detailRows[ply] };
  }

  function moveCell(ply: number | undefined, detailRow: HTMLTableRowElement) {
    const cell = createElement('td');
    if (ply === undefined) return cell;
    const move = moves[ply];
    const button = createElement('button', 'car-move');
    button.dataset.label = move.label;
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', detailRow.id);
    button.append(badge(move.label), createElement('span', 'car-san', move.san), createElement('span', 'car-sr-only', `, ${move.label}`));
    button.onclick = () => {
      if (openPly === ply) {
        close();
        return;
      }
      open(ply);
      onOpen(ply);
    };
    buttons[ply] = button;
    detailRows[ply] = detailRow;
    cell.append(button);
    return cell;
  }

  const turns = new Map<number, { white?: number; black?: number }>();
  moves.forEach((move, ply) => {
    const turn = turns.get(move.moveNumber) ?? {};
    turn[move.isWhiteMove ? 'white' : 'black'] = ply;
    turns.set(move.moveNumber, turn);
  });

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
  return { table, open, close };
}

function boardButton(className: string, text = '') {
  const button = createElement('button', `car-board-button ${className}`, text);
  button.type = 'button';
  return button;
}

function boardPlayer() {
  const element = createElement('p', 'car-board-player');
  const avatar = createElement('span', 'car-board-avatar');
  const king = createElement('img');
  king.alt = '';
  avatar.append(king);
  const name = createElement('span', 'car-board-name');
  const side = createElement('span', 'car-sr-only');
  element.append(avatar, name, side);
  return {
    element,
    show(player: PlayerSummary, playerSide: Side) {
      element.dataset.side = playerSide;
      king.src = kingImage(playerSide);
      element.title = player.name;
      name.textContent = player.name;
      side.textContent = playerSide === 'white' ? ' (White)' : ' (Black)';
    },
  };
}

function boardSection(review: StockfishReview, startWithBlackAtBottom: boolean) {
  const board = createBoard(startWithBlackAtBottom);
  let blackAtBottom = startWithBlackAtBottom;
  const topPlayer = boardPlayer();
  const bottomPlayer = boardPlayer();
  const showPlayers = () => {
    topPlayer.show(blackAtBottom ? review.white : review.black, blackAtBottom ? 'white' : 'black');
    bottomPlayer.show(blackAtBottom ? review.black : review.white, blackAtBottom ? 'black' : 'white');
  };
  showPlayers();
  const status = createElement('p', 'car-board-status');
  status.setAttribute('role', 'status');
  const previous = boardButton('car-board-step car-board-previous');
  previous.setAttribute('aria-label', 'Previous move');
  const next = boardButton('car-board-step car-board-next');
  next.setAttribute('aria-label', 'Next move');
  const flip = boardButton('car-board-flip', 'Flip');
  flip.setAttribute('aria-label', 'Flip board');

  flip.onclick = () => {
    blackAtBottom = !blackAtBottom;
    board.flip();
    showPlayers();
  };

  let currentPly = -1;
  const lastPly = review.moves.length - 1;
  function showPly(ply: number) {
    const movesForward = ply === currentPly + 1;
    currentPly = ply;
    const move = ply >= 0 ? review.moves[ply] : null;
    board.show(
      move
        ? { fen: move.fenAfter, played: move.played, better: move.better, marker: badge(move.label), description: `Position after ${moveName(move)}, ${move.label}` }
        : { fen: review.startFen, played: null, better: null, marker: null, description: 'Starting position' },
      movesForward,
    );
    status.replaceChildren(...(move ? [badge(move.label), moveName(move)] : ['Starting position']));
    previous.setAttribute('aria-disabled', String(ply < 0));
    next.setAttribute('aria-disabled', String(ply >= lastPly));
  }
  showPly(-1);

  const topBar = createElement('div', 'car-board-bar');
  topBar.append(topPlayer.element, flip);
  const bottomBar = createElement('div', 'car-board-bar');
  bottomBar.append(bottomPlayer.element, status, previous, next);
  const element = createElement('section', 'car-board-section');
  element.setAttribute('aria-label', 'Board');
  element.append(topBar, board.element, bottomBar);

  return {
    element,
    previous,
    next,
    showPly,
    stepTarget: (delta: number) => Math.min(lastPly, Math.max(-1, currentPly + delta)),
    currentPly: () => currentPly,
  };
}

function section(title: string, content: HTMLElement) {
  const wrapper = createElement('section', 'car-section');
  const card = createElement('div', 'car-card');
  card.append(content);
  wrapper.append(createElement('h3', 'car-section-title', title), card);
  return wrapper;
}

export function openReviewPanel(review: StockfishReview, blackAtBottom: boolean) {
  const style = createElement('style');
  style.textContent = REVIEW_STYLES;
  document.head.append(style);

  const dialog = createElement('dialog', 'car-review');
  dialog.setAttribute('aria-labelledby', 'car-review-title');

  const header = createElement('div', 'car-review-header');
  const heading = createElement('div', 'car-review-heading');
  const title = createElement('h2', 'car-review-title', 'Game review');
  title.id = 'car-review-title';
  heading.append(title, createElement('p', 'car-review-subtitle', 'Analysed by Stockfish in your browser'));
  const minimize = createElement('button', 'car-review-button car-review-minimize');
  minimize.type = 'button';
  minimize.setAttribute('aria-controls', 'car-review-body');
  const setMinimized = (minimized: boolean) => {
    dialog.dataset.minimized = String(minimized);
    minimize.setAttribute('aria-label', minimized ? 'Restore review' : 'Minimize review');
    minimize.setAttribute('aria-expanded', String(!minimized));
    if (!dialog.open) return;
    dialog.close();
    if (minimized) dialog.show();
    else dialog.showModal();
    minimize.focus();
  };
  minimize.onclick = () => setMinimized(dialog.dataset.minimized !== 'true');
  setMinimized(false);
  const close = createElement('button', 'car-review-button', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close review');
  close.onclick = () => dialog.close();
  const actions = createElement('div', 'car-review-actions');
  actions.append(minimize, close);
  header.append(heading, actions);

  const players = createElement('div', 'car-players');
  const caption = createElement('span', 'car-players-caption', 'Accuracy');
  caption.setAttribute('aria-hidden', 'true');
  players.append(playerCard(review.white, 'white'), caption, playerCard(review.black, 'black'));

  const boardView = boardSection(review, blackAtBottom);
  const moveList = movesTable(review.moves, review.white, review.black, (ply) => boardView.showPly(ply));
  const body = createElement('div', 'car-review-body');
  body.id = 'car-review-body';
  const details = createElement('div', 'car-review-details');

  function goTo(ply: number) {
    boardView.showPly(ply);
    if (ply < 0) {
      moveList.close();
      return;
    }
    const { button, detailRow } = moveList.open(ply);
    detailRow.scrollIntoView({ block: 'nearest' });
    button.scrollIntoView({ block: 'nearest' });
  }

  function step(delta: number) {
    const ply = boardView.stepTarget(delta);
    if (ply !== boardView.currentPly()) goTo(ply);
  }

  function goToNextMove(side: Side, label: MoveLabel) {
    const plies = review.moves.flatMap((move, ply) => (move.isWhiteMove === (side === 'white') && move.label === label ? [ply] : []));
    goTo(plies.find((ply) => ply > boardView.currentPly()) ?? plies[0]);
  }
  boardView.previous.onclick = () => step(-1);
  boardView.next.onclick = () => step(1);

  details.append(
    players,
    section('Move types · click a number to jump to the move', labelsTable(review.white, review.black, goToNextMove)),
    section('Moves · click a move to see why', moveList.table),
    createElement(
      'p',
      'car-review-note',
      "Accuracy is worked out the way Lichess does it, and moves are labelled by how much they change each player's winning chances. Results can differ from Chess.com's Game Review.",
    ),
  );
  body.append(boardView.element, details);

  dialog.append(header, body);
  const returnFocus = document.activeElement;
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.remove();
    style.remove();
    if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
  });
  document.body.append(dialog);
  dialog.showModal();
  close.focus();
  return dialog;
}
