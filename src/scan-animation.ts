import { pieceImage } from './board.ts';
import { squareAt } from './board-geometry.ts';
import { createElement } from './dom.ts';

export interface MoveReplay {
  fenBefore: string;
  fenAfter: string;
  from: string;
  to: string;
  blackAtBottom: boolean;
  move: string;
  winBefore: number;
  drop: number;
}

export interface BlunderReplay extends MoveReplay {
  opponent: string;
  game: number;
  details: string[];
}

export const SCAN_ANIMATION_STYLES = `
  .car-scan { display: grid; justify-items: center; gap: 10px; }
  .car-scan [hidden] { display: none !important; }
  .car-mini { container-type: inline-size; position: relative; display: grid; grid-template-columns: repeat(8, 1fr); width: 100%; max-width: 216px; aspect-ratio: 1;
    overflow: hidden; border-radius: 8px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4); }
  .car-mini[data-shake="true"] { animation: car-shake 0.45s ease-in-out; }
  .car-mini-square { position: relative; background: #ebecd0; }
  .car-mini-square[data-dark="true"] { background: #779556; }
  .car-mini-square::before { content: ''; position: absolute; inset: 0; }
  .car-mini-square[data-trail="true"]::before { background: rgba(129, 182, 76, 0.55); animation: car-fade 1.8s ease-out forwards; }
  .car-mini-square[data-blunder="from"]::before { box-shadow: inset 0 0 0 3px rgba(250, 65, 45, 0.85); }
  .car-mini-square[data-blunder="to"]::before { background: #e8392a; animation: car-blunder-pulse 0.6s ease-in-out 4; }
  .car-mini-square[data-blunder="to"] .car-mini-piece { filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px #ff2d1a); animation: car-piece-land 0.45s cubic-bezier(0.3, 1.6, 0.5, 1); }
  .car-mini-marker { position: absolute; top: 0; left: 0; z-index: 3; width: 12.5%; height: 12.5%; pointer-events: none; }
  .car-mini-marker span { position: absolute; top: 3%; right: 3%; display: grid; place-items: center; width: 42%; aspect-ratio: 1; border: 2px solid #fff; border-radius: 50%;
    background: #fa412d; color: #fff; font-size: 2.6cqi; font-weight: 900; line-height: 1; letter-spacing: -0.05em; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
    animation: car-marker-pop 0.4s cubic-bezier(0.3, 1.6, 0.5, 1); }
  .car-mini-coord { position: absolute; z-index: 1; color: #779556; font-size: clamp(8px, 3.2cqi, 11px); font-weight: 700; line-height: 1; pointer-events: none; }
  .car-mini-square[data-dark="true"] .car-mini-coord { color: #ebecd0; }
  .car-mini-rank { top: 4%; left: 6%; }
  .car-mini-file { right: 6%; bottom: 4%; }
  .car-mini-piece { position: absolute; inset: 5%; background: center / contain no-repeat; }
  .car-mini-mover { position: absolute; top: 0; left: 0; z-index: 2; width: 12.5%; height: 12.5%; background: center / 90% no-repeat;
    filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.5)); transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); }
  .car-mini-sweep { position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.22) 50%, transparent 65%); background-size: 250% 100%;
    animation: car-sweep 2.4s linear infinite; }
  .car-mini-knight { position: absolute; top: 0; left: 0; z-index: 2; width: 12.5%; height: 12.5%; background: center / 90% no-repeat;
    filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.4)); transition: transform 0.45s cubic-bezier(0.3, 1.6, 0.5, 1); }
  .car-mini-badge { position: absolute; inset: auto 8px 8px; z-index: 3; display: grid; justify-items: center; gap: 2px; padding: 8px 10px;
    border-radius: 10px; background: rgba(38, 36, 33, 0.92); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5); animation: car-badge-in 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
  .car-mini-badge[data-place="top"] { inset: 8px 8px auto; }
  .car-mini-badge strong { padding: 2px 10px; border-radius: 6px; background: #fa412d; color: #fff; font-size: 18px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .car-mini-badge span { color: #ff8a7e; font-size: 12px; font-weight: 700; }
  .car-scan-caption { margin: 0; overflow: hidden; max-width: 100%; color: #a7a6a2; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
  .car-scan-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }
  .car-scan-stat { display: grid; gap: 2px; margin: 0; padding: 10px 12px; border-radius: 10px; background: #1f1d1a; color: #a7a6a2; font-size: 12px; }
  .car-scan-stat strong { justify-self: start; color: #fff; font-size: 18px; font-variant-numeric: tabular-nums; }
  .car-scan-blunders[data-found="true"] strong { color: #fa412d; }
  .car-scan-blunders[data-pop="true"] strong { animation: car-pop 0.5s ease-out; }
  .car-scan-detail { display: none; box-sizing: border-box; gap: 10px; width: 100%; padding: 14px; border-radius: 12px; background: #1f1d1a; }
  .car-scan-detail[data-pop="true"] { animation: car-detail-in 0.35s ease-out; }
  .car-scan-detail-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .car-scan-detail-head strong { padding: 3px 12px; border-radius: 7px; background: #fa412d; color: #fff; font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .car-scan-detail-head span { color: #ff8a7e; font-size: 14px; font-weight: 700; }
  .car-scan-detail p { margin: 0; color: #a7a6a2; font-size: 12px; }
  .car-scan-detail ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .car-scan-detail li { padding: 3px 10px; border-radius: 999px; background: #34322f; color: #e8e6e3; font-size: 12px; font-weight: 600; }
  .car-win { display: grid; gap: 6px; width: 100%; }
  .car-win-labels { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; color: #a7a6a2; font-size: 12px; }
  .car-win-labels strong { color: #fff; font-size: 14px; font-variant-numeric: tabular-nums; }
  .car-win-track { position: relative; height: 10px; overflow: hidden; border-radius: 5px; background: #3c3a37; }
  .car-win-lost, .car-win-fill { position: absolute; inset: 0 auto 0 0; border-radius: 5px; }
  .car-win-lost { background: #fa412d; }
  .car-win-lost[data-pulse="true"] { animation: car-blunder-pulse 0.6s ease-in-out 3; }
  .car-win-fill { background: #e8e6e3; transition: width 0.9s cubic-bezier(0.4, 0, 0.2, 1) 0.15s; }
  .car-scan-games { display: grid; gap: 8px; width: 100%; }
  .car-scan-games-label { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 10px; margin: 0; color: #a7a6a2; font-size: 12px; }
  .car-scan-games-label strong { color: #fff; font-variant-numeric: tabular-nums; }
  .car-scan-dots { display: flex; flex-wrap: wrap; gap: 5px; margin: 0; padding: 0; list-style: none; }
  .car-scan-dot { width: 12px; height: 12px; border-radius: 50%; background: #3c3a37; }
  .car-scan-dot[data-state="current"] { background: #e8e6e3; animation: car-dot-pulse 1s ease-in-out infinite; }
  .car-scan-dot[data-state="clean"] { background: #81b64c; }
  .car-scan-dot[data-state="blunder"] { background: #fa412d; }
  @keyframes car-dot-pulse { 50% { opacity: 0.35; } }
  @keyframes car-sweep { from { background-position: 150% 0; } to { background-position: -100% 0; } }
  @keyframes car-fade { to { opacity: 0; } }
  @keyframes car-blunder-pulse { 50% { background: #ff7a6b; } }
  @keyframes car-piece-land { from { transform: translateY(-14%) scale(1.2); } }
  @keyframes car-marker-pop { from { transform: scale(0); } }
  @keyframes car-detail-in { from { opacity: 0; transform: translateY(-6px); } }
  @keyframes car-shake { 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }
  @keyframes car-pop { 40% { transform: scale(1.6); } }
  @keyframes car-badge-in { from { opacity: 0; transform: translateY(10px) scale(0.9); } }
  @media (prefers-reduced-motion: reduce) {
    .car-mini-sweep { display: none; }
    .car-mini-knight, .car-mini-mover { transition: none; }
    .car-mini[data-shake="true"], .car-mini-badge, .car-scan-blunders[data-pop="true"] strong,
    .car-mini-square[data-trail="true"]::before, .car-mini-square[data-blunder="to"]::before, .car-mini-square[data-blunder="to"] .car-mini-piece,
    .car-mini-marker span, .car-scan-detail[data-pop="true"], .car-win-lost[data-pulse="true"], .car-scan-dot[data-state="current"] { animation: none; }
    .car-win-fill { transition: none; }
  }
`;

const KNIGHT_TOUR = ['b1', 'c3', 'e4', 'g5', 'h7', 'f8', 'd7', 'b8', 'a6', 'b4', 'c2', 'e1', 'g2', 'h4', 'f5', 'd6', 'b5', 'a3'];
const KNIGHT_HOP_MS = 650;
const LIVE_FRAME_MS = 140;
const REPLAY_PAUSE_MS = 450;
const REPLAY_SLIDE_MS = 550;
const REPLAY_HOLD_MS = 2400;
const MAX_QUEUED_REPLAYS = 3;
const FILES = 'abcdefgh';
const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];
const EMPTY_BOARD = Array<string>(64).fill('');

type GameState = 'current' | 'clean' | 'blunder';

interface Frame {
  fen: string;
  blackAtBottom: boolean;
  caption: string;
}

function squareIndex(square: string, blackAtBottom: boolean) {
  const index = (8 - Number(square[1])) * 8 + FILES.indexOf(square[0]);
  return blackAtBottom ? 63 - index : index;
}

function boardPieces(fen: string, blackAtBottom: boolean): string[] {
  const pieces = fen
    .split(' ')[0]
    .split('/')
    .flatMap((rank) =>
      [...rank].flatMap((symbol) => (/\d/.test(symbol) ? Array<string>(Number(symbol)).fill('') : [(symbol === symbol.toUpperCase() ? 'w' : 'b') + symbol.toUpperCase()])),
    );
  return blackAtBottom ? pieces.reverse() : pieces;
}

function imageUrl(code: string) {
  const image = pieceImage(code);
  return image ? `url("${image.replaceAll('"', '%22')}")` : '';
}

const squareOffset = (index: number) => `translate(${(index % 8) * 100}%, ${Math.floor(index / 8) * 100}%)`;

function restartAnimation(element: HTMLElement, attribute: string, value = 'true') {
  element.dataset[attribute] = 'false';
  void element.offsetWidth;
  element.dataset[attribute] = value;
}

const winChanceLost = (drop: number) => `−${Math.round(drop)}%`;

function preloadPieces() {
  for (const code of PIECE_CODES) {
    const preload = new Image();
    preload.src = pieceImage(code) ?? '';
    preload.decode().catch(() => {});
  }
}

export function createMiniBoard({ coordinates = false } = {}) {
  preloadPieces();
  const element = createElement('div', 'car-mini');
  element.setAttribute('aria-hidden', 'true');
  const pieceSlots: HTMLElement[] = [];
  const squares = Array.from({ length: 64 }, (_, index) => {
    const square = createElement('div', 'car-mini-square');
    square.dataset.dark = String((Math.floor(index / 8) + (index % 8)) % 2 === 1);
    const slot = createElement('div', 'car-mini-piece');
    pieceSlots.push(slot);
    square.append(slot);
    return square;
  });
  const mover = createElement('div', 'car-mini-mover');
  mover.hidden = true;
  const badge = createElement('div', 'car-mini-badge');
  badge.hidden = true;
  const badgeMove = createElement('strong');
  const badgeCost = createElement('span');
  badge.append(badgeMove, badgeCost);
  const marker = createElement('div', 'car-mini-marker');
  marker.hidden = true;
  marker.append(createElement('span', undefined, '??'));
  element.append(...squares, mover, marker, badge);
  const rankLabels = coordinates ? squares.filter((_, index) => index % 8 === 0).map((square) => square.appendChild(createElement('span', 'car-mini-coord car-mini-rank'))) : [];
  const fileLabels = coordinates ? squares.slice(56).map((square) => square.appendChild(createElement('span', 'car-mini-coord car-mini-file'))) : [];

  let shownPieces = EMPTY_BOARD;
  const timers = new Set<number>();

  function drawPieces(pieces: string[]) {
    pieces.forEach((piece, index) => {
      if (piece !== shownPieces[index]) pieceSlots[index].style.backgroundImage = piece ? imageUrl(piece) : '';
    });
    shownPieces = pieces;
  }

  function later(callback: () => void, ms: number) {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      callback();
    }, ms);
    timers.add(timer);
  }

  function clearMarks() {
    mover.hidden = true;
    marker.hidden = true;
    badge.hidden = true;
    for (const square of squares) {
      square.dataset.trail = 'false';
      square.dataset.blunder = 'false';
    }
  }

  function labelCoordinates(blackAtBottom: boolean) {
    rankLabels.forEach((label, row) => (label.textContent = squareAt({ column: 0, row }, blackAtBottom)[1]));
    fileLabels.forEach((label, column) => (label.textContent = squareAt({ column, row: 7 }, blackAtBottom)[0]));
  }

  function cancel() {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    clearMarks();
  }

  return {
    element,
    drawPosition(fen: string, blackAtBottom: boolean) {
      drawPieces(boardPieces(fen, blackAtBottom));
    },
    clearPieces() {
      drawPieces(EMPTY_BOARD);
    },
    trail(square: string) {
      const index = squareIndex(square, false);
      restartAnimation(squares[index], 'trail');
      return squareOffset(index);
    },
    cancel,
    playReplay(replay: MoveReplay, { onLand, onDone, holdMs }: { onLand?: () => void; onDone?: () => void; holdMs?: number } = {}) {
      cancel();
      const fromIndex = squareIndex(replay.from, replay.blackAtBottom);
      const toIndex = squareIndex(replay.to, replay.blackAtBottom);
      const before = boardPieces(replay.fenBefore, replay.blackAtBottom);
      labelCoordinates(replay.blackAtBottom);
      drawPieces(before);

      later(() => {
        mover.style.backgroundImage = imageUrl(before[fromIndex]);
        mover.style.transition = 'none';
        mover.style.transform = squareOffset(fromIndex);
        mover.hidden = false;
        pieceSlots[fromIndex].style.backgroundImage = '';
        shownPieces = shownPieces.map((piece, index) => (index === fromIndex ? '' : piece));
        void mover.offsetWidth;
        mover.style.transition = '';
        mover.style.transform = squareOffset(toIndex);
      }, REPLAY_PAUSE_MS);

      later(() => {
        mover.hidden = true;
        drawPieces(boardPieces(replay.fenAfter, replay.blackAtBottom));
        squares[fromIndex].dataset.blunder = 'from';
        restartAnimation(squares[toIndex], 'blunder', 'to');
        restartAnimation(element, 'shake');
        marker.style.transform = squareOffset(toIndex);
        marker.hidden = false;
        badge.dataset.place = Math.max(fromIndex, toIndex) >= 48 ? 'top' : 'bottom';
        badgeMove.textContent = replay.move;
        badgeCost.textContent = `Blunder · ${winChanceLost(replay.drop)} win chance`;
        badge.hidden = false;
        onLand?.();
      }, REPLAY_PAUSE_MS + REPLAY_SLIDE_MS);

      if (holdMs === undefined) return;
      later(() => {
        clearMarks();
        onDone?.();
      }, REPLAY_PAUSE_MS + REPLAY_SLIDE_MS + holdMs);
    },
  };
}

export function createWinChange() {
  const element = createElement('div', 'car-win');
  const labels = createElement('p', 'car-win-labels');
  const values = createElement('strong');
  labels.append(createElement('span', undefined, 'Your win chance'), values);
  const track = createElement('div', 'car-win-track');
  track.setAttribute('aria-hidden', 'true');
  const lost = createElement('div', 'car-win-lost');
  const fill = createElement('div', 'car-win-fill');
  track.append(lost, fill);
  element.append(labels, track);

  return {
    element,
    show(winBefore: number, drop: number) {
      const before = Math.round(winBefore);
      const after = Math.max(0, Math.round(winBefore - drop));
      values.textContent = `${before}% → ${after}%`;
      lost.style.width = `${before}%`;
      restartAnimation(lost, 'pulse');
      fill.style.transition = 'none';
      fill.style.width = `${before}%`;
      void fill.offsetWidth;
      fill.style.transition = '';
      fill.style.width = `${after}%`;
    },
  };
}

export function createScanAnimation() {
  const element = createElement('div', 'car-scan');
  element.hidden = true;

  const board = createMiniBoard();
  const sweep = createElement('div', 'car-mini-sweep');
  const knight = createElement('div', 'car-mini-knight');
  knight.style.backgroundImage = imageUrl('wN');
  board.element.append(sweep, knight);

  const caption = createElement('p', 'car-scan-caption');
  const stats = createElement('div', 'car-scan-stats');
  const blunders = createElement('p', 'car-scan-stat car-scan-blunders');
  const blunderCount = createElement('strong', undefined, '0');
  blunders.append(createElement('span', undefined, 'Blunders found'), blunderCount);
  const timeLeft = createElement('p', 'car-scan-stat');
  const timeLeftValue = createElement('strong');
  timeLeft.append(createElement('span', undefined, 'Time left'), timeLeftValue);
  stats.append(blunders, timeLeft);

  const winChange = createWinChange();
  const detail = createElement('div', 'car-scan-detail');
  detail.hidden = true;

  const games = createElement('div', 'car-scan-games');
  games.setAttribute('role', 'progressbar');
  games.setAttribute('aria-label', 'Games analysed');
  games.setAttribute('aria-valuemin', '0');
  const gamesLabel = createElement('p', 'car-scan-games-label');
  const gamesDone = createElement('strong');
  const gamesWithBlunders = createElement('span');
  gamesLabel.append(gamesDone, gamesWithBlunders);
  const dots = createElement('ol', 'car-scan-dots');
  dots.setAttribute('aria-hidden', 'true');
  games.append(gamesLabel, dots);
  games.hidden = true;

  element.append(board.element, caption, stats, detail, games);

  let knightTimer: number | undefined;
  let liveTimer: number | undefined;
  let pendingFrame: Frame | null = null;
  let replaying = false;
  let blunderTotal = 0;
  let gamesFinished = 0;
  const replays: BlunderReplay[] = [];
  const blunderGames = new Set<number>();

  function showDetail(replay: BlunderReplay) {
    const head = createElement('div', 'car-scan-detail-head');
    head.append(createElement('strong', undefined, replay.move), createElement('span', undefined, `${winChanceLost(replay.drop)} win chance`));
    const details = createElement('ul');
    details.append(...replay.details.map((text) => createElement('li', undefined, text)));
    detail.replaceChildren(head, createElement('p', undefined, `Game ${replay.game} · vs ${replay.opponent}`), winChange.element, details);
    winChange.show(replay.winBefore, replay.drop);
    restartAnimation(detail, 'pop');
    detail.hidden = false;
  }

  function countBlunder() {
    blunderTotal++;
    blunderCount.textContent = String(blunderTotal);
    blunders.dataset.found = 'true';
    restartAnimation(blunders, 'pop');
  }

  function setGameState(index: number, state: GameState) {
    const dot = dots.children[index];
    if (dot instanceof HTMLElement) dot.dataset.state = state;
  }

  function showGamesLabel() {
    const total = dots.children.length;
    gamesDone.textContent = `${gamesFinished} of ${total} games`;
    gamesWithBlunders.textContent = `${blunderGames.size} with blunders`;
    games.setAttribute('aria-valuenow', String(gamesFinished));
    games.setAttribute('aria-valuetext', `${gamesFinished} of ${total} games analysed, ${blunderGames.size} with blunders`);
  }

  function drawPendingFrame() {
    liveTimer = undefined;
    if (replaying || !pendingFrame) return;
    board.drawPosition(pendingFrame.fen, pendingFrame.blackAtBottom);
    caption.textContent = pendingFrame.caption;
    pendingFrame = null;
  }

  function scheduleLiveFrame() {
    if (liveTimer === undefined && !replaying) liveTimer = window.setTimeout(drawPendingFrame, LIVE_FRAME_MS);
  }

  function playNextReplay() {
    const replay = replays.shift();
    if (!replay) {
      replaying = false;
      scheduleLiveFrame();
      return;
    }
    replaying = true;
    caption.textContent = `Blunder in game ${replay.game} · vs ${replay.opponent}`;
    board.playReplay(replay, {
      holdMs: REPLAY_HOLD_MS,
      onLand() {
        countBlunder();
        showDetail(replay);
      },
      onDone: playNextReplay,
    });
  }

  function hopKnight(step: number) {
    knight.style.transform = board.trail(KNIGHT_TOUR[step % KNIGHT_TOUR.length]);
  }

  function reset() {
    clearInterval(knightTimer);
    clearTimeout(liveTimer);
    liveTimer = undefined;
    board.cancel();
    replays.length = 0;
    replaying = false;
    pendingFrame = null;
  }

  return {
    element,
    showFetching() {
      reset();
      element.hidden = false;
      board.clearPieces();
      sweep.hidden = true;
      knight.hidden = false;
      caption.textContent = 'Fetching your games…';
      stats.hidden = true;
      detail.hidden = true;
      games.hidden = true;
      let step = 0;
      hopKnight(step);
      knightTimer = window.setInterval(() => hopKnight(++step), KNIGHT_HOP_MS);
    },
    showAnalysing(time: string, total: number) {
      reset();
      element.hidden = false;
      knight.hidden = true;
      sweep.hidden = false;
      blunderTotal = 0;
      blunderCount.textContent = '0';
      blunders.dataset.found = 'false';
      timeLeftValue.textContent = time;
      stats.hidden = false;
      detail.replaceChildren();
      detail.hidden = true;
      gamesFinished = 0;
      blunderGames.clear();
      dots.replaceChildren(...Array.from({ length: total }, () => createElement('li', 'car-scan-dot')));
      games.setAttribute('aria-valuemax', String(total));
      games.hidden = false;
      setGameState(0, 'current');
      showGamesLabel();
    },
    showPosition(fen: string, blackAtBottom: boolean, text: string) {
      pendingFrame = { fen, blackAtBottom, caption: text };
      scheduleLiveFrame();
    },
    showBlunder(replay: BlunderReplay) {
      blunderGames.add(replay.game - 1);
      replays.push(replay);
      while (replays.length > MAX_QUEUED_REPLAYS) {
        replays.shift();
        countBlunder();
      }
      if (!replaying) playNextReplay();
    },
    showGamesDone(done: number) {
      for (let index = gamesFinished; index < done; index++) setGameState(index, blunderGames.has(index) ? 'blunder' : 'clean');
      gamesFinished = done;
      if (done < dots.children.length) setGameState(done, 'current');
      showGamesLabel();
    },
    showTimeLeft(time: string) {
      timeLeftValue.textContent = time;
    },
    stop() {
      reset();
      element.hidden = true;
    },
  };
}
