import { gameOnPage, loadFinishedGame, type GameAddress } from './chess-com-game.ts';
import { createElement } from './dom.ts';
import { OPEN_ENGINE_MESSAGE, REVIEW_PORT_NAME, type ReviewRequest, type ReviewUpdate, type StockfishReview } from './messages.ts';
import { openReviewPanel } from './review-panel.ts';

(() => {
  interface RunState {
    listUrl: string;
    queue: string[];
    reviewed: number;
    limit: number;
    previousPageFingerprint?: string;
  }

  type Progress = Pick<RunState, 'reviewed' | 'limit'>;
  type Panel = ReturnType<typeof createPanel>;

  const STATE_KEY = 'chessAutoReview.state';
  const COLLAPSED_KEY = 'chessAutoReview.collapsed';
  const MAX_GAMES = 10;
  const POLL_MS = 500;
  const REVIEW_START_TIMEOUT_MS = 15000;
  const REVIEW_TIMEOUT_MS = 120000;
  const GAME_LIST_TIMEOUT_MS = 20000;
  const PAUSE_BETWEEN_GAMES_MS = 2000;
  const DAILY_LIMIT_CHECK_MS = 1500;
  const GAME_OVER_ATTEMPTS = 6;
  const GAME_OVER_RETRY_MS = 2000;
  const LOADER_SELECTOR = '.loading-chart-component.game-arc-loader';
  const DAILY_LIMIT_SELECTOR = 'dialog.modal-hero-rotation-component[open]';
  const GAME_CELL_SELECTOR = '.game-history-games-accuracy-cell';
  const REVIEW_LINK_SELECTOR = `${GAME_CELL_SELECTOR} a.game-accuracy-review-button[href]`;
  const GAME_LINK_SELECTOR = 'a[href*="/game/"]:not(.game-accuracy-review-button)';
  const GAME_OVER_SELECTOR = '.game-over-modal-shell-container';
  const GAME_OVER_LINK_SELECTOR = `${GAME_OVER_SELECTOR} a[href*="/game/"]`;

  const PANEL_STYLES = `
    .car-panel { position: fixed; right: 16px; bottom: 16px; z-index: 10000; width: 260px; overflow: hidden;
      border-radius: 10px; background: #262421; color: #e8e6e3; font: 14px/1.4 system-ui, sans-serif;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45); }
    .car-panel [hidden] { display: none !important; }
    .car-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #1f1d1a; }
    .car-title { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 14px; font-weight: 700; }
    .car-dot { width: 8px; height: 8px; border-radius: 50%; background: #6b6966; }
    .car-panel[data-running="true"] .car-dot { background: #81b64c; animation: car-pulse 1.2s ease-in-out infinite; }
    .car-toggle { padding: 0 6px; border: none; border-radius: 4px; background: none; color: inherit; font-size: 18px; line-height: 1; cursor: pointer; }
    .car-body { display: grid; gap: 12px; padding: 12px; }
    .car-count { margin: 0; color: #a7a6a2; font-size: 12px; }
    .car-count strong { display: block; color: #fff; font-size: 28px; line-height: 1.1; }
    .car-status { margin: 0; }
    .car-field { display: grid; gap: 4px; color: #a7a6a2; font-size: 12px; }
    .car-input { padding: 7px 8px; border: 1px solid #3c3a37; border-radius: 6px; background: #1f1d1a; color: #fff; font: inherit; }
    .car-input[aria-invalid="true"] { border-color: #c84b31; }
    .car-progress { height: 6px; overflow: hidden; border-radius: 3px; background: #3c3a37; }
    .car-progress-bar { height: 100%; background: #81b64c; transition: width 0.3s; }
    .car-button { padding: 10px; border: none; border-radius: 6px; background: #81b64c; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
    .car-button:hover { filter: brightness(1.1); }
    .car-panel[data-running="true"] .car-button { background: #c84b31; }
    .car-panel :focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    @keyframes car-pulse { 50% { opacity: 0.3; } }
    @media (prefers-reduced-motion: reduce) {
      .car-panel[data-running="true"] .car-dot { animation: none; }
      .car-progress-bar { transition: none; }
    }
  `;

  const IDLE_MESSAGE = 'Reviews only the games that still have a Review button.';
  const REVIEW_NOT_STARTED_MESSAGE =
    "Stopped. Chess.com didn't start this review, so your daily review limit may be used up. No Premium? Open a finished game and press Review with Stockfish.";
  const REVIEW_TIMED_OUT_MESSAGE = 'Stopped. Chess.com took too long to finish this review.';
  const DAILY_LIMIT_MESSAGE =
    "Stopped. You've reached Chess.com's daily Game Review limit. No Premium? Open a finished game and press Review with Stockfish.";
  const STOCKFISH_IDLE_MESSAGE = 'No Premium? Review this game with Stockfish, right here in your browser.';
  const GAME_NOUN = 'game reviewed';
  const GAMES_NOUN = 'games reviewed';
  const POSITIONS_NOUN = 'positions analysed';

  const isGameListPage = () => /^\/(games\/archive|member\/[^/]+\/games)/.test(location.pathname);
  const isReviewPage = () => location.pathname.startsWith('/analysis/game/');

  const loadState = (): RunState | null => {
    try {
      const state: RunState | null = JSON.parse(localStorage.getItem(STATE_KEY) ?? 'null');
      return state?.listUrl && parseLimit(state.limit) ? state : null;
    } catch {
      return null;
    }
  };
  const saveState = (state: RunState) => localStorage.setItem(STATE_KEY, JSON.stringify(state));
  const clearState = () => localStorage.removeItem(STATE_KEY);
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function waitFor(condition: () => unknown, timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (condition()) return true;
      await sleep(POLL_MS);
    }
    return false;
  }

  function parseLimit(value: unknown): number | null {
    const limit = Number(value);
    return Number.isInteger(limit) && limit >= 1 && limit <= MAX_GAMES ? limit : null;
  }

  function createPanel() {
    const style = createElement('style');
    style.textContent = PANEL_STYLES;
    document.head.append(style);

    const root = createElement('section', 'car-panel');
    root.setAttribute('aria-labelledby', 'car-title');

    const header = createElement('div', 'car-header');
    const title = createElement('h2', 'car-title');
    title.id = 'car-title';
    title.append(createElement('span', 'car-dot'), 'Game Review');
    const toggle = createElement('button', 'car-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'car-body');
    header.append(title, toggle);

    const body = createElement('div', 'car-body');
    body.id = 'car-body';

    const count = createElement('p', 'car-count');
    const countNumber = createElement('strong');
    const countLabel = createElement('span');
    count.append(countNumber, countLabel);

    const progress = createElement('div', 'car-progress');
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', 'Review progress');
    progress.setAttribute('aria-valuemin', '0');
    const progressBar = createElement('div', 'car-progress-bar');
    progress.append(progressBar);

    const status = createElement('p', 'car-status');
    status.setAttribute('role', 'status');

    const field = createElement('label', 'car-field', `Games to review (1–${MAX_GAMES})`);
    const limitInput = createElement('input', 'car-input');
    limitInput.type = 'number';
    limitInput.min = '1';
    limitInput.max = String(MAX_GAMES);
    limitInput.required = true;
    limitInput.placeholder = `1–${MAX_GAMES}`;
    limitInput.oninput = () => limitInput.removeAttribute('aria-invalid');
    field.append(limitInput);

    const button = createElement('button', 'car-button');
    button.type = 'button';

    body.append(count, progress, status, field, button);
    root.append(header, body);
    document.body.append(root);

    function setCollapsed(collapsed: boolean) {
      body.hidden = collapsed;
      toggle.textContent = collapsed ? '+' : '–';
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.setAttribute('aria-label', collapsed ? 'Expand Game Review' : 'Minimize Game Review');
      localStorage.setItem(COLLAPSED_KEY, String(collapsed));
    }
    toggle.onclick = () => setCollapsed(!body.hidden);
    setCollapsed(localStorage.getItem(COLLAPSED_KEY) === 'true');

    function showCount(done: number, total: number | null, noun: string) {
      countNumber.textContent = String(done);
      countLabel.textContent = total ? `of ${total} ${noun}` : noun;
      progress.hidden = !total;
      if (total) {
        progress.setAttribute('aria-valuemax', String(total));
        progress.setAttribute('aria-valuenow', String(done));
        progressBar.style.width = `${Math.min(100, (done / total) * 100)}%`;
      }
    }

    return {
      showIdle(message: string, reviewed = 0) {
        root.dataset.running = 'false';
        status.textContent = message;
        showCount(reviewed, null, reviewed === 1 ? GAME_NOUN : GAMES_NOUN);
        count.hidden = reviewed === 0;
        field.hidden = !isGameListPage();
        button.hidden = !isGameListPage();
        button.textContent = 'Start reviewing';
        button.onclick = () => {
          const limit = parseLimit(limitInput.value);
          if (!limit) {
            limitInput.setAttribute('aria-invalid', 'true');
            status.textContent = `Enter how many games to review, from 1 to ${MAX_GAMES}.`;
            limitInput.focus();
            return;
          }
          limitInput.removeAttribute('aria-invalid');
          start(limit);
        };
      },
      showRunning(message: string, { reviewed, limit }: Progress) {
        root.dataset.running = 'true';
        status.textContent = message;
        showCount(reviewed, limit, GAMES_NOUN);
        count.hidden = false;
        field.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stop;
      },
      showStockfishOffer(message: string) {
        root.dataset.running = 'false';
        status.textContent = message;
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        button.hidden = false;
        button.textContent = 'Review with Stockfish';
        button.onclick = reviewWithStockfish;
      },
      showStockfishProgress(done: number, total: number) {
        root.dataset.running = 'true';
        status.textContent = total ? 'Analysing the game with Stockfish…' : 'Starting Stockfish…';
        showCount(done, total || null, POSITIONS_NOUN);
        count.hidden = !total;
        field.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stopStockfish;
      },
      showStockfishReady(review: StockfishReview) {
        root.dataset.running = 'false';
        status.textContent = 'Review ready.';
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        button.hidden = false;
        button.textContent = 'Show review';
        button.onclick = () => showReview(review);
      },
      remove() {
        root.remove();
        style.remove();
      },
    };
  }

  function pageNumber(url: string) {
    return new URL(url).searchParams.get('page');
  }

  function finish(message: string, reviewed: number) {
    clearState();
    panel?.showIdle(message, reviewed);
  }

  function start(limit: number) {
    const listUrl = new URL(location.href);
    if (!listUrl.searchParams.has('page')) listUrl.searchParams.set('page', '1');
    const state: RunState = { listUrl: listUrl.href, queue: [], reviewed: 0, limit };
    saveState(state);
    panel?.showRunning('Looking for unreviewed games…', state);
    queueGameListPage();
  }

  function stop() {
    const reviewed = loadState()?.reviewed ?? 0;
    finish('Stopped.', reviewed);
  }

  async function queueGameListPage() {
    const gamesFound = await waitFor(() => document.querySelector(GAME_CELL_SELECTOR), GAME_LIST_TIMEOUT_MS);
    const state = loadState();
    if (!state) return;
    if (!gamesFound) {
      finish('All done. No more games to review.', state.reviewed);
      return;
    }

    const pageFingerprint = [...document.querySelectorAll<HTMLAnchorElement>(GAME_LINK_SELECTOR)].map((link) => link.href).join(' ');
    if (pageFingerprint && pageFingerprint === state.previousPageFingerprint) {
      finish('All done. Reached the last page.', state.reviewed);
      return;
    }

    const reviewLinks = [...document.querySelectorAll<HTMLAnchorElement>(REVIEW_LINK_SELECTOR)].map((link) => link.href);
    saveState({ ...state, queue: reviewLinks, previousPageFingerprint: pageFingerprint });
    goToNextGame();
  }

  async function goToNextGame() {
    const state = loadState();
    if (!state) return;

    if (state.reviewed >= state.limit) {
      finish('All done.', state.reviewed);
      return;
    }

    if (state.queue.length === 0) {
      const nextPage = new URL(state.listUrl);
      nextPage.searchParams.set('page', String(Number(pageNumber(state.listUrl)) + 1));
      saveState({ ...state, listUrl: nextPage.href });
      panel?.showRunning(`Moving to page ${pageNumber(nextPage.href)}…`, state);
      location.href = nextPage.href;
      return;
    }

    const [nextGame, ...remaining] = state.queue;
    saveState({ ...state, queue: remaining });
    panel?.showRunning(`Page ${pageNumber(state.listUrl)}: opening the next game…`, state);
    await sleep(PAUSE_BETWEEN_GAMES_MS);
    if (!loadState()) return;
    location.href = nextGame;
  }

  async function reviewCurrentGame() {
    const startState = loadState();
    if (!startState) return;
    panel?.showRunning('Reviewing this game…', startState);
    const started = await waitFor(() => document.querySelector(LOADER_SELECTOR), REVIEW_START_TIMEOUT_MS);
    const finished = started && (await waitFor(() => !document.querySelector(LOADER_SELECTOR), REVIEW_TIMEOUT_MS));
    const limitReached = finished && (await waitFor(() => document.querySelector(DAILY_LIMIT_SELECTOR), DAILY_LIMIT_CHECK_MS));
    const state = loadState();
    if (!state) return;
    if (!finished) {
      finish(started ? REVIEW_TIMED_OUT_MESSAGE : REVIEW_NOT_STARTED_MESSAGE, state.reviewed);
      return;
    }
    if (limitReached) {
      finish(DAILY_LIMIT_MESSAGE, state.reviewed);
      return;
    }
    const reviewedState = { ...state, reviewed: state.reviewed + 1 };
    saveState(reviewedState);
    panel?.showRunning('Review finished.', reviewedState);
    goToNextGame();
  }

  function showReview(review: StockfishReview) {
    reviewDialog?.close();
    const viewer = new URLSearchParams(location.search).get('username')?.toLowerCase();
    reviewDialog = openReviewPanel(review, viewer === review.black.name.toLowerCase());
  }

  function cancelStockfish() {
    stockfishRun++;
    stockfishPort?.disconnect();
    stockfishPort = null;
  }

  function stopStockfish() {
    cancelStockfish();
    panel?.showStockfishOffer(STOCKFISH_IDLE_MESSAGE);
  }

  async function reviewWithStockfish() {
    const game = stockfishGame;
    if (!game) return;
    cancelStockfish();
    const run = stockfishRun;
    panel?.showStockfishProgress(0, 0);

    const engineOpened = await chrome.runtime.sendMessage(OPEN_ENGINE_MESSAGE).catch(() => false);
    if (run !== stockfishRun) return;
    if (engineOpened !== true) {
      panel?.showStockfishOffer('Could not start Stockfish. Reload the page and try again.');
      return;
    }

    const port = chrome.runtime.connect({ name: REVIEW_PORT_NAME });
    stockfishPort = port;
    port.onMessage.addListener((update: ReviewUpdate) => {
      if (update.type === 'progress') {
        panel?.showStockfishProgress(update.done, update.total);
        return;
      }
      cancelStockfish();
      if (update.type === 'done') {
        panel?.showStockfishReady(update.review);
        showReview(update.review);
      } else {
        panel?.showStockfishOffer(update.message);
      }
    });
    port.onDisconnect.addListener(() => {
      if (stockfishPort !== port) return;
      stockfishPort = null;
      panel?.showStockfishOffer('Stockfish stopped unexpectedly. Try again.');
    });
    port.postMessage(game);
  }

  async function offerStockfishWhenFinished(address: GameAddress, attempts = 1) {
    const pathname = location.pathname;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const game = await loadFinishedGame(address);
      if (panel || location.pathname !== pathname) return;
      if (game) {
        stockfishGame = game;
        panel = createPanel();
        panel.showStockfishOffer(STOCKFISH_IDLE_MESSAGE);
        return;
      }
      if (attempt < attempts) await sleep(GAME_OVER_RETRY_MS);
    }
  }

  function createIdlePanel() {
    const idlePanel = createPanel();
    idlePanel.showIdle(IDLE_MESSAGE);
    return idlePanel;
  }

  let panel: Panel | null = null;
  let currentPath = location.pathname;
  let stockfishPort: chrome.runtime.Port | null = null;
  let stockfishRun = 0;
  let stockfishGame: ReviewRequest | null = null;
  let reviewDialog: HTMLDialogElement | null = null;

  function showPanelForPage() {
    if (isGameListPage()) {
      panel = createIdlePanel();
      return;
    }
    const address = gameOnPage(location.pathname);
    if (address) offerStockfishWhenFinished(address);
  }

  let gameOverId: string | null = null;

  function offerStockfishOnGameOver() {
    if (panel || !document.querySelector(GAME_OVER_SELECTOR)) return;
    const link = document.querySelector<HTMLAnchorElement>(GAME_OVER_LINK_SELECTOR);
    const address = gameOnPage(link ? link.pathname : location.pathname);
    if (!address || address.id === gameOverId) return;
    gameOverId = address.id;
    offerStockfishWhenFinished(address, GAME_OVER_ATTEMPTS);
  }

  function handleNavigation() {
    if (location.pathname === currentPath) return;
    currentPath = location.pathname;
    cancelStockfish();
    stockfishGame = null;
    reviewDialog?.close();
    if (panel && loadState()) return;
    panel?.remove();
    panel = null;
    showPanelForPage();
  }

  const savedState = loadState();
  if (savedState && isGameListPage()) {
    panel = createPanel();
    panel.showRunning('Looking for unreviewed games…', savedState);
    queueGameListPage();
  } else if (savedState && isReviewPage()) {
    panel = createPanel();
    reviewCurrentGame();
  } else {
    showPanelForPage();
  }
  navigation.addEventListener('currententrychange', handleNavigation);
  new MutationObserver(offerStockfishOnGameOver).observe(document.body, { childList: true, subtree: true });
})();
