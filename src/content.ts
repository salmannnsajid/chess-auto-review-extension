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
  const REVIEW_SETTLE_MS = 3000;
  const REVIEW_TIMEOUT_MS = 120000;
  const GAME_LIST_TIMEOUT_MS = 20000;
  const PAUSE_BETWEEN_GAMES_MS = 2000;
  const LOADER_SELECTOR = '.loading-chart-component.game-arc-loader';
  const GAME_CELL_SELECTOR = '.game-history-games-accuracy-cell';
  const REVIEW_LINK_SELECTOR = `${GAME_CELL_SELECTOR} a.game-accuracy-review-button[href]`;
  const GAME_LINK_SELECTOR = 'a[href*="/game/"]:not(.game-accuracy-review-button)';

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

  function createElement<Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    className?: string,
    text?: string,
  ): HTMLElementTagNameMap[Tag] {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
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
    title.append(createElement('span', 'car-dot'), 'Auto Review');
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
      toggle.setAttribute('aria-label', collapsed ? 'Expand Auto Review' : 'Minimize Auto Review');
      localStorage.setItem(COLLAPSED_KEY, String(collapsed));
    }
    toggle.onclick = () => setCollapsed(!body.hidden);
    setCollapsed(localStorage.getItem(COLLAPSED_KEY) === 'true');

    function showCount(reviewed: number, limit: number | null) {
      countNumber.textContent = String(reviewed);
      countLabel.textContent = limit ? `of ${limit} games reviewed` : 'games reviewed';
      progress.hidden = !limit;
      if (limit) {
        progress.setAttribute('aria-valuemax', String(limit));
        progress.setAttribute('aria-valuenow', String(reviewed));
        progressBar.style.width = `${Math.min(100, (reviewed / limit) * 100)}%`;
      }
    }

    return {
      showIdle(message: string, reviewed = 0) {
        root.dataset.running = 'false';
        status.textContent = message;
        showCount(reviewed, null);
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
        showCount(reviewed, limit);
        count.hidden = false;
        field.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stop;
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
    await sleep(REVIEW_SETTLE_MS);
    await waitFor(() => !document.querySelector(LOADER_SELECTOR), REVIEW_TIMEOUT_MS);
    const state = loadState();
    if (!state) return;
    const reviewedState = { ...state, reviewed: state.reviewed + 1 };
    saveState(reviewedState);
    panel?.showRunning('Review finished.', reviewedState);
    goToNextGame();
  }

  function createIdlePanel() {
    const idlePanel = createPanel();
    idlePanel.showIdle(IDLE_MESSAGE);
    return idlePanel;
  }

  let panel: Panel | null = null;
  let currentPath = location.pathname;

  function handleNavigation() {
    if (location.pathname === currentPath) return;
    currentPath = location.pathname;
    if (panel && loadState()) return;
    panel?.remove();
    panel = isGameListPage() ? createIdlePanel() : null;
  }

  const savedState = loadState();
  if (savedState && isGameListPage()) {
    panel = createPanel();
    panel.showRunning('Looking for unreviewed games…', savedState);
    queueGameListPage();
  } else if (savedState && isReviewPage()) {
    panel = createPanel();
    reviewCurrentGame();
  } else if (isGameListPage()) {
    panel = createIdlePanel();
  }
  navigation.addEventListener('currententrychange', handleNavigation);
})();
