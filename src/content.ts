import { isValidUsername, loadRecentGames, MONTHS_SEARCHED, TIME_CLASSES, type TimeClassChoice } from './chess-com-archive.ts';
import { gameOnPage, loadFinishedGame, type GameAddress } from './chess-com-game.ts';
import { createElement } from './dom.ts';
import {
  OPEN_ENGINE_MESSAGE,
  PATTERNS_PORT_NAME,
  REVIEW_PORT_NAME,
  type PatternRequest,
  type PatternUpdate,
  type ReviewRequest,
  type ReviewUpdate,
  type ScanGame,
  type StockfishReview,
} from './messages.ts';
import { createPatternsReport, PATTERNS_STYLES } from './patterns-panel.ts';
import { blunderTags, type PatternReport } from './patterns.ts';
import { openReviewPanel } from './review-panel.ts';
import { createScanAnimation, SCAN_ANIMATION_STYLES, type BlunderReplay } from './scan-animation.ts';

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

  interface GamePlayer {
    name: string;
    side: 'White' | 'Black';
  }

  const STATE_KEY = 'chessAutoReview.state';
  const COLLAPSED_KEY = 'chessAutoReview.collapsed';
  const SCAN_PLAYER_KEY = 'chessAutoReview.scanPlayer';
  const SCAN_GAME_COUNTS = [10, 20, 30, 50];
  const DEFAULT_SCAN_GAMES = 30;
  const SCAN_SECONDS_PER_GAME = 11;
  const PLAYER_IN_PATH_PATTERN = /^\/(?:games\/archive|member)\/([^/]+)/;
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
    .car-panel { position: fixed; inset: auto 16px 16px auto; z-index: 10000; width: 260px; margin: 0; padding: 0; overflow: hidden; border: none;
      border-radius: 10px; background: #262421; color: #e8e6e3; font: 14px/1.4 system-ui, sans-serif;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45); }
    .car-panel[data-centered="true"] { inset: 0; width: min(440px, calc(100vw - 32px)); height: fit-content; max-height: calc(100vh - 32px); margin: auto;
      overflow-y: auto; border: 1px solid #3a3835; border-radius: 16px; font-size: 15px; box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6); }
    .car-panel::backdrop { background: rgba(0, 0, 0, 0.55); }
    .car-panel[data-centered="true"] .car-header { padding: 14px 18px; }
    .car-panel[data-centered="true"] .car-title { font-size: 17px; }
    .car-panel[data-centered="true"] .car-body { gap: 14px; padding: 18px 22px 22px; }
    .car-panel[data-centered="true"]:not([data-layout="results"]) .car-mini { max-width: clamp(160px, calc(100vh - 470px), 340px); }
    .car-panel[data-centered="true"] .car-scan-caption { font-size: 13px; }
    .car-panel[data-centered="true"] .car-header { position: sticky; top: 0; z-index: 5; }
    .car-panel[data-centered="true"][data-layout="analysis"] :is(.car-count, .car-progress) { display: none; }
    .car-panel[data-running="true"][data-layout="analysis"] .car-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .car-panel[data-running="true"][data-layout="analysis"] .car-button { border: 1px solid #4a4845; background: none; color: #d0cfcc; font-weight: 600; }
    .car-panel[data-running="true"][data-layout="analysis"] .car-button:hover { background: #34322f; color: #fff; filter: none; }
    .car-panel[data-centered="true"][data-layout="results"] { width: min(920px, calc(100vw - 32px)); }
    .car-panel[data-centered="true"][data-layout="results"] .car-body { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .car-panel[data-centered="true"][data-layout="results"] .car-body > :not(.car-button, .car-secondary) { grid-column: 1 / -1; }
    .car-panel[data-centered="true"][data-layout="results"] .car-status { color: #a7a6a2; font-size: 13px; }
    @media (min-width: 760px) {
      .car-panel[data-centered="true"][data-layout="analysis"] { --car-board: max(240px, min(520px, calc(100vh - 140px), calc(100vw - 440px))); width: fit-content; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-body { grid-template-columns: var(--car-board) 320px; grid-template-rows: repeat(8, auto) 1fr;
        column-gap: 28px; align-items: start; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-scan { display: contents; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-body > *,
      .car-panel[data-centered="true"][data-layout="analysis"] .car-scan > * { grid-column: 2; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-mini { grid-row: 1 / -1; grid-column: 1; width: var(--car-board); max-width: none; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-scan-caption { color: #e8e6e3; font-size: 14px; font-weight: 600; white-space: normal; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-scan-detail { display: grid; }
      .car-panel[data-centered="true"][data-layout="analysis"] .car-mini-badge { display: none; }
    }
    .car-panel [hidden] { display: none !important; }
    .car-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #1f1d1a; }
    .car-title { display: flex; align-items: center; gap: 8px; min-width: 0; margin: 0; font-size: 14px; font-weight: 700; }
    .car-title-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .car-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: #6b6966; }
    .car-panel[data-running="true"] .car-dot { background: #81b64c; animation: car-pulse 1.2s ease-in-out infinite; }
    .car-toggle { padding: 0 6px; border: none; border-radius: 4px; background: none; color: inherit; font-size: 18px; line-height: 1; cursor: pointer; }
    .car-body { display: grid; gap: 12px; padding: 12px; }
    .car-count { margin: 0; color: #a7a6a2; font-size: 12px; }
    .car-count strong { display: block; color: #fff; font-size: 28px; line-height: 1.1; }
    .car-status { margin: 0; }
    .car-status-notice { display: block; padding: 10px 12px; border: 1px solid rgba(246, 196, 69, 0.5); border-radius: 8px; background: rgba(246, 196, 69, 0.12); color: #f6d47a; font-weight: 600; }
    .car-field { display: grid; gap: 4px; color: #a7a6a2; font-size: 12px; }
    .car-input { padding: 7px 8px; border: 1px solid #3c3a37; border-radius: 6px; background: #1f1d1a; color: #fff; font: inherit; }
    .car-input[aria-invalid="true"] { border-color: #c84b31; }
    .car-progress { height: 6px; overflow: hidden; border-radius: 3px; background: #3c3a37; }
    .car-progress-bar { height: 100%; background: #81b64c; transition: width 0.3s; }
    .car-button { padding: 10px; border: none; border-radius: 6px; background: #81b64c; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
    .car-button:hover { filter: brightness(1.1); }
    .car-panel[data-running="true"] .car-button { background: #c84b31; }
    .car-form { display: grid; gap: 8px; }
    .car-hint { margin: 0; color: #a7a6a2; font-size: 12px; }
    .car-choice { display: grid; gap: 6px; min-width: 0; margin: 0; padding: 0; border: none; color: #a7a6a2; font-size: 12px; }
    .car-choice legend { margin-bottom: 4px; padding: 0; }
    .car-choice-option { display: flex; align-items: center; gap: 8px; padding: 7px 8px; overflow: hidden; border: 1px solid #3c3a37; border-radius: 6px;
      background: #1f1d1a; color: #fff; font-size: 14px; white-space: nowrap; text-overflow: ellipsis; cursor: pointer; }
    .car-choice-option:has(:checked) { border-color: #81b64c; }
    .car-choice-option input { margin: 0; accent-color: #81b64c; }
    .car-secondary { padding: 8px; border: 1px solid #3c3a37; border-radius: 6px; background: none; color: #e8e6e3; font: inherit; cursor: pointer; }
    .car-secondary:hover { background: #34322f; }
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
  const SCAN_NOUN = 'games analysed';
  const PANEL_TITLE = 'Game Review';
  const SCAN_TITLE = 'Find recurring blunders';
  const SCAN_PROGRESS_TITLE = 'Finding blunders for';
  const RESULTS_TITLE = 'Your recurring blunders';
  const ANALYSING_MESSAGE = 'Analysing your games with Stockfish…';
  const SCAN_IDLE_MESSAGE = 'Find the mistakes you keep making, using Stockfish on your recent games.';

  const scanMinutes = (games: number) => Math.max(1, Math.round((games * SCAN_SECONDS_PER_GAME) / 60));
  const timeLeft = (ms: number) => (ms < 60000 ? 'under a minute' : `about ${Math.round(ms / 60000)} min`);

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
    style.textContent = PANEL_STYLES + SCAN_ANIMATION_STYLES + PATTERNS_STYLES;
    document.head.append(style);

    const root = createElement('dialog', 'car-panel');
    root.setAttribute('aria-labelledby', 'car-title');
    root.addEventListener('cancel', (event) => {
      event.preventDefault();
      setCollapsed(true);
    });

    const header = createElement('div', 'car-header');
    const title = createElement('h2', 'car-title');
    title.id = 'car-title';
    const titleText = createElement('span', 'car-title-text', PANEL_TITLE);
    title.append(createElement('span', 'car-dot'), titleText);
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

    const scanForm = createElement('div', 'car-form');
    const playerField = createElement('label', 'car-field', 'Chess.com player');
    const playerInput = createElement('input', 'car-input');
    playerInput.type = 'text';
    playerInput.autocomplete = 'off';
    playerInput.spellcheck = false;
    playerInput.required = true;
    playerInput.oninput = () => playerInput.removeAttribute('aria-invalid');
    playerField.append(playerInput);
    const playerChoice = createElement('fieldset', 'car-choice');
    const playerChoiceLegend = createElement('legend', undefined, 'Find blunders for');
    const timeClassField = createElement('label', 'car-field', 'Game mode');
    const timeClassSelect = createElement('select', 'car-input');
    timeClassSelect.append(new Option('All', 'all'), ...TIME_CLASSES.map((timeClass) => new Option(timeClass.charAt(0).toUpperCase() + timeClass.slice(1), timeClass)));
    timeClassField.append(timeClassSelect);
    const countField = createElement('label', 'car-field', 'Number of games');
    const countSelect = createElement('select', 'car-input');
    countSelect.append(
      ...SCAN_GAME_COUNTS.map((games) => {
        const label = `Last ${games} games · about ${scanMinutes(games)} min${games === SCAN_GAME_COUNTS.at(-1) ? ' (most)' : ''}`;
        return new Option(label, String(games), games === DEFAULT_SCAN_GAMES, games === DEFAULT_SCAN_GAMES);
      }),
    );
    countField.append(countSelect);
    const estimate = createElement('p', 'car-hint', 'Keep this tab open while it runs.');
    scanForm.append(playerField, playerChoice, timeClassField, countField, estimate);

    const button = createElement('button', 'car-button');
    button.type = 'button';
    const secondaryButton = createElement('button', 'car-secondary');
    secondaryButton.type = 'button';

    const scanAnimation = createScanAnimation();
    const results = createElement('div', 'car-results');
    let stopResults = () => {};

    body.append(scanAnimation.element, count, progress, status, field, scanForm, results, button, secondaryButton);
    root.append(header, body);
    document.body.append(root);
    root.show();

    let scanLayout = false;

    function placePanel() {
      const centered = scanLayout && !body.hidden;
      if (root.dataset.centered === String(centered)) return;
      root.dataset.centered = String(centered);
      if (!root.open) return;
      root.close();
      if (centered) root.showModal();
      else root.show();
      toggle.focus();
    }

    function useScanLayout(on: boolean, heading = PANEL_TITLE, layout: 'form' | 'analysis' | 'results' = 'form') {
      if (layout !== 'results') {
        stopResults();
        stopResults = () => {};
        results.replaceChildren();
      }
      results.hidden = layout !== 'results';
      scanLayout = on;
      root.dataset.layout = layout;
      titleText.textContent = heading;
      placePanel();
    }

    function setCollapsed(collapsed: boolean) {
      body.hidden = collapsed;
      toggle.textContent = collapsed ? '+' : '–';
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.setAttribute('aria-label', collapsed ? 'Expand Game Review' : 'Minimize Game Review');
      localStorage.setItem(COLLAPSED_KEY, String(collapsed));
      placePanel();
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

    let leaveScanForm = () => {};

    function showPlayerChoices(players: GamePlayer[], preferred: string | null) {
      playerChoice.replaceChildren(
        playerChoiceLegend,
        ...players.map(({ name, side }) => {
          const option = createElement('label', 'car-choice-option');
          const radio = createElement('input');
          radio.type = 'radio';
          radio.name = 'car-scan-player';
          radio.value = name;
          radio.checked = name.toLowerCase() === preferred?.toLowerCase();
          option.append(radio, `${name} (${side})`);
          return option;
        }),
      );
    }

    function chosenPlayer(players: GamePlayer[] | null) {
      if (!players) {
        const player = playerInput.value.trim();
        if (isValidUsername(player)) return player;
        playerInput.setAttribute('aria-invalid', 'true');
        status.textContent = 'Enter a Chess.com username: 3 to 25 letters, numbers, - or _.';
        playerInput.focus();
        return null;
      }
      const chosen = playerChoice.querySelector<HTMLInputElement>('input:checked');
      if (chosen) return chosen.value;
      status.textContent = 'Choose which player to find recurring blunders for.';
      playerChoice.querySelector('input')?.focus();
      return null;
    }

    function showScanOffer(openForm: () => void) {
      secondaryButton.hidden = false;
      secondaryButton.textContent = 'Find recurring blunders';
      secondaryButton.onclick = openForm;
    }

    return {
      showIdle(message: string, reviewed = 0) {
        useScanLayout(false);
        root.dataset.running = 'false';
        status.textContent = message;
        showCount(reviewed, null, reviewed === 1 ? GAME_NOUN : GAMES_NOUN);
        count.hidden = reviewed === 0;
        field.hidden = !isGameListPage();
        scanForm.hidden = true;
        button.hidden = !isGameListPage();
        showScanOffer(() => this.showScanForm(SCAN_IDLE_MESSAGE, () => this.showIdle(IDLE_MESSAGE)));
        secondaryButton.hidden = !isGameListPage();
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
        useScanLayout(false);
        root.dataset.running = 'true';
        status.textContent = message;
        showCount(reviewed, limit, GAMES_NOUN);
        count.hidden = false;
        field.hidden = true;
        scanForm.hidden = true;
        secondaryButton.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stop;
      },
      showStockfishOffer(message: string) {
        useScanLayout(false);
        root.dataset.running = 'false';
        status.textContent = message;
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        scanForm.hidden = true;
        button.hidden = false;
        button.textContent = 'Review with Stockfish';
        button.onclick = reviewWithStockfish;
        showScanOffer(() => this.showScanForm(SCAN_IDLE_MESSAGE, () => this.showStockfishOffer(message)));
      },
      showStockfishProgress(done: number, total: number) {
        useScanLayout(false);
        root.dataset.running = 'true';
        status.textContent = total ? 'Analysing the game with Stockfish…' : 'Starting Stockfish…';
        showCount(done, total || null, POSITIONS_NOUN);
        count.hidden = !total;
        field.hidden = true;
        scanForm.hidden = true;
        secondaryButton.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stopStockfish;
      },
      showStockfishReady(review: StockfishReview) {
        useScanLayout(false);
        root.dataset.running = 'false';
        status.textContent = 'Review ready.';
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        scanForm.hidden = true;
        button.hidden = false;
        button.textContent = 'Show review';
        button.onclick = () => showReview(review);
        showScanOffer(() => this.showScanForm(SCAN_IDLE_MESSAGE, () => this.showStockfishReady(review)));
      },
      showScanForm(message: string, back?: () => void) {
        if (back) leaveScanForm = back;
        scanAnimation.stop();
        setCollapsed(false);
        useScanLayout(true, SCAN_TITLE);
        root.dataset.running = 'false';
        status.textContent = message;
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        scanForm.hidden = false;
        const players = playersInGame();
        const preferred = playerOnPage() ?? localStorage.getItem(SCAN_PLAYER_KEY);
        playerField.hidden = players !== null;
        playerChoice.hidden = players === null;
        if (players) showPlayerChoices(players, preferred);
        else playerInput.value ||= preferred ?? '';
        button.hidden = false;
        button.textContent = 'Find recurring blunders';
        button.onclick = () => {
          const player = chosenPlayer(players);
          if (!player) return;
          const timeClass = TIME_CLASSES.find((choice) => choice === timeClassSelect.value) ?? 'all';
          const games = SCAN_GAME_COUNTS.find((count) => String(count) === countSelect.value) ?? DEFAULT_SCAN_GAMES;
          findRecurringBlunders(player, timeClass, games);
        };
        secondaryButton.hidden = false;
        secondaryButton.textContent = 'Back';
        secondaryButton.onclick = () => leaveScanForm();
      },
      showScanNotice(message: string) {
        this.showScanForm(message);
        status.replaceChildren(createElement('span', 'car-status-notice', message));
      },
      showScanProgress(message: string, done: number, total: number, subject: string) {
        useScanLayout(true, `${SCAN_PROGRESS_TITLE} ${subject}${total ? ` · ${done}/${total}` : ''}`, 'analysis');
        root.dataset.running = 'true';
        status.textContent = message;
        showCount(done, total || null, SCAN_NOUN);
        count.hidden = !total;
        field.hidden = true;
        scanForm.hidden = true;
        secondaryButton.hidden = true;
        button.hidden = false;
        button.textContent = 'Stop';
        button.onclick = stopScan;
      },
      showScanResults(report: PatternReport, scope: string) {
        scanAnimation.stop();
        useScanLayout(true, RESULTS_TITLE, 'results');
        root.dataset.running = 'false';
        status.textContent = scope;
        count.hidden = true;
        progress.hidden = true;
        field.hidden = true;
        scanForm.hidden = true;
        const patterns = createPatternsReport(report);
        stopResults = patterns.stop;
        results.replaceChildren(patterns.element);
        root.scrollTop = 0;
        patterns.element.focus({ preventScroll: true });
        button.hidden = false;
        button.textContent = 'New search';
        button.onclick = () => this.showScanForm(SCAN_IDLE_MESSAGE);
        secondaryButton.hidden = false;
        secondaryButton.textContent = 'Done';
        secondaryButton.onclick = () => leaveScanForm();
      },
      showScanFetching() {
        scanAnimation.showFetching();
      },
      showScanAnalysing(time: string, total: number) {
        scanAnimation.showAnalysing(time, total);
      },
      showScanGamesDone(done: number) {
        scanAnimation.showGamesDone(done);
      },
      showScanPosition(fen: string, blackAtBottom: boolean, caption: string) {
        scanAnimation.showPosition(fen, blackAtBottom, caption);
      },
      showScanBlunder(replay: BlunderReplay) {
        scanAnimation.showBlunder(replay);
      },
      showScanTimeLeft(time: string) {
        scanAnimation.showTimeLeft(time);
      },
      remove() {
        scanAnimation.stop();
        stopResults();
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

  function playersInGame(): GamePlayer[] | null {
    if (!stockfishGame || !gameOnPage(location.pathname)) return null;
    const players: GamePlayer[] = [
      { name: stockfishGame.whiteName, side: 'White' },
      { name: stockfishGame.blackName, side: 'Black' },
    ];
    return players.every(({ name }) => isValidUsername(name)) ? players : null;
  }

  function playerOnPage() {
    const player = PLAYER_IN_PATH_PATTERN.exec(location.pathname)?.[1] ?? new URLSearchParams(location.search).get('username');
    return player && isValidUsername(player) ? player : null;
  }

  function stopScan() {
    cancelStockfish();
    panel?.showScanForm('Stopped.');
  }

  async function findRecurringBlunders(player: string, timeClass: TimeClassChoice, games: number) {
    cancelStockfish();
    const run = stockfishRun;
    localStorage.setItem(SCAN_PLAYER_KEY, player);
    const gamesNoun = timeClass === 'all' ? 'games' : `${timeClass} games`;
    const subject = `${player} · ${timeClass === 'all' ? 'All games' : `${timeClass.charAt(0).toUpperCase()}${timeClass.slice(1)}`}`;
    panel?.showScanProgress('Fetching games from Chess.com…', 0, 0, subject);
    panel?.showScanFetching();

    let scanGames: ScanGame[] | null;
    try {
      scanGames = await loadRecentGames(player, timeClass, games);
    } catch {
      if (run === stockfishRun) panel?.showScanForm("Couldn't load games from Chess.com. Check your connection and try again.");
      return;
    }
    if (run !== stockfishRun) return;
    if (scanGames === null) {
      panel?.showScanForm(`There is no Chess.com player called ${player}.`);
      return;
    }
    if (scanGames.length === 0) {
      panel?.showScanNotice(`${player} has no ${gamesNoun} in the last ${MONTHS_SEARCHED} months they played.`);
      return;
    }

    const engineOpened = await chrome.runtime.sendMessage(OPEN_ENGINE_MESSAGE).catch(() => false);
    if (run !== stockfishRun) return;
    if (engineOpened !== true) {
      panel?.showScanForm('Could not start Stockfish. Reload the page and try again.');
      return;
    }

    const analysedGames = scanGames;
    const total = analysedGames.length;
    const scope = `${player} · last ${total} ${gamesNoun} · Stockfish in your browser`;
    const startedAt = Date.now();
    panel?.showScanProgress(ANALYSING_MESSAGE, 0, total, subject);
    panel?.showScanAnalysing(`about ${scanMinutes(total)} min`, total);
    const port = chrome.runtime.connect({ name: PATTERNS_PORT_NAME });
    stockfishPort = port;
    port.onMessage.addListener((update: PatternUpdate) => {
      if (update.type === 'position') {
        const { playerIsWhite, opponent } = analysedGames[update.game];
        panel?.showScanPosition(update.fen, !playerIsWhite, `Game ${update.game + 1} of ${total} · vs ${opponent} · move ${update.fen.split(' ')[5]}`);
        return;
      }
      if (update.type === 'progress') {
        const msLeft = ((Date.now() - startedAt) / update.done) * (update.total - update.done);
        panel?.showScanProgress(ANALYSING_MESSAGE, update.done, update.total, subject);
        panel?.showScanGamesDone(update.done);
        panel?.showScanTimeLeft(timeLeft(msLeft));
        return;
      }
      if (update.type === 'blunder') {
        const { playerIsWhite, opponent } = analysedGames[update.game];
        const { moveNumber, san, winBefore, drop, from, to, fenBefore, fenAfter } = update.blunder;
        const details = blunderTags(update.blunder);
        panel?.showScanBlunder({
          fenBefore,
          fenAfter,
          from,
          to,
          blackAtBottom: !playerIsWhite,
          move: `${moveNumber}${playerIsWhite ? '.' : '...'} ${san}??`,
          winBefore,
          drop,
          opponent,
          game: update.game + 1,
          details,
        });
        return;
      }
      cancelStockfish();
      if (update.type === 'done') {
        panel?.showScanResults(update.report, scope);
      } else {
        panel?.showScanForm(update.message);
      }
    });
    port.onDisconnect.addListener(() => {
      if (stockfishPort !== port) return;
      stockfishPort = null;
      panel?.showScanForm('Stockfish stopped unexpectedly. Try again.');
    });
    port.postMessage({ games: scanGames } satisfies PatternRequest);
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
