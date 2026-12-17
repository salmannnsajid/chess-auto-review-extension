import { pieceImage } from './board.ts';
import { createElement } from './dom.ts';
import { createMiniBoard, createWinChange } from './scan-animation.ts';
import { blunderTags, focusTips, LOW_TIME_SHARE, percent, PHASES, pieceName, type CostlyBlunder, type PatternReport, type Tip } from './patterns.ts';

export const PATTERNS_STYLES = `
  .car-patterns { display: grid; gap: 16px; font-size: 14px; line-height: 1.45; animation: car-patterns-in 0.25s ease-out; }
  .car-patterns:focus { outline: none; }
  @keyframes car-patterns-in { from { opacity: 0; transform: translateY(8px); } }
  .car-patterns h3 { margin: 0; color: #a7a6a2; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
  .car-patterns p { margin: 0; }
  .car-hero { display: grid; grid-template-columns: 64px minmax(0, 1fr); align-items: center; gap: 16px; padding: 16px 18px; border: 1px solid #4b6b2f; border-radius: 16px;
    background: linear-gradient(135deg, rgba(129, 182, 76, 0.22), rgba(129, 182, 76, 0.04)); }
  .car-hero-icon { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 16px; background: #ebecd0; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.12); }
  .car-hero-icon img { width: 50px; height: 50px; }
  .car-hero-kicker { color: #a3d160; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
  .car-hero-title { margin: 2px 0 4px; color: #fff; font-size: 20px; font-weight: 800; letter-spacing: -0.01em; }
  .car-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 0; }
  [data-accent="green"] { --car-accent: #81b64c; }
  [data-accent="blue"] { --car-accent: #6aa8f0; }
  [data-accent="amber"] { --car-accent: #f6b443; }
  [data-accent="red"] { --car-accent: #ff6b5b; }
  [data-accent="purple"] { --car-accent: #b892f5; }
  [data-accent="teal"] { --car-accent: #4fc8c8; }
  .car-stat, .car-card { background: #1f1d1a; }
  .car-stat { display: flex; flex-direction: column-reverse; justify-content: flex-end; gap: 2px; padding: 12px 14px; border-radius: 14px; }
  .car-stat dt { color: #a7a6a2; font-size: 12px; }
  .car-stat dd { margin: 0; color: var(--car-accent, #fff); font-size: 26px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .car-stat-detail { display: block; color: #8b8987; font-size: 11px; }
  .car-more { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .car-more li { display: grid; border: 1px solid #34322f; grid-template-columns: 8px minmax(0, 1fr); gap: 12px; padding: 10px 12px; border-radius: 12px; background: #1f1d1a; }
  .car-more li::before { content: ''; width: 8px; height: 8px; margin-top: 7px; border-radius: 50%; background: var(--car-accent, #34322f); }
  .car-more strong { color: #fff; }
  .car-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .car-card { display: grid; align-content: start; gap: 10px; padding: 14px 16px; border-radius: 14px; }
  .car-card-wide { grid-column: 1 / -1; }
  .car-big { color: var(--car-accent, #fff); font-size: 28px; font-weight: 800; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .car-big small { margin-left: 4px; color: #8b8987; font-size: 14px; font-weight: 600; letter-spacing: 0; }
  .car-card-text { color: #d0cfcc; font-size: 13px; }
  .car-phases { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .car-phase { display: grid; grid-template-columns: 86px minmax(0, 1fr) 64px; align-items: center; gap: 10px; }
  .car-phase-name { text-transform: capitalize; }
  .car-phase-track { height: 8px; overflow: hidden; border-radius: 4px; background: #3c3a37; }
  .car-phase-bar { height: 100%; border-radius: 4px; background: var(--car-accent, #81b64c); }
  .car-record-win { color: #81b64c; }
  .car-record-draw { color: #a7a6a2; }
  .car-record-loss { color: #ff6b5b; }
  .car-phase-value { color: #fff; font-variant-numeric: tabular-nums; text-align: right; }
  .car-pieces { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .car-piece-chip { display: flex; align-items: center; gap: 6px; padding: 4px 10px 4px 4px; border-radius: 999px; background: #34322f; color: #fff; font-weight: 700; }
  .car-piece-chip img { width: 28px; height: 28px; padding: 2px; border-radius: 50%; background: #ebecd0; }
  .car-replay { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 20px; }
  .car-replay-side { display: grid; grid-template-rows: auto auto 1fr; gap: 12px; min-width: 0; }
  .car-why { display: grid; gap: 8px; padding: 12px 14px; border-radius: 12px; background: #262421; }
  .car-why-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .car-why-head span { color: #ff7769; font-weight: 700; font-variant-numeric: tabular-nums; }
  .car-why-reason { color: #fff; font-weight: 600; }
  .car-why-better { color: #a3d160; }
  .car-replay-game { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .car-replay-game li { padding: 2px 9px; border-radius: 999px; background: #34322f; color: #d0cfcc; font-size: 12px; font-weight: 600; }
  .car-replay-list { position: relative; min-height: 160px; }
  .car-replay-list > .car-blunders { position: absolute; inset: 0; align-content: start; overflow-y: scroll; padding-right: 6px; scrollbar-width: thin; scrollbar-color: #6b6966 #262421; }
  .car-replay-board { display: grid; align-content: start; gap: 12px; }
  .car-patterns .car-mini { max-width: 340px; }
  .car-patterns .car-mini-badge { display: none; }
  .car-blunders { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .car-blunder { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 4px 10px 4px 4px; border: 1px solid transparent; border-radius: 10px;
    background: #262421; }
  .car-blunder:has([aria-pressed="true"]) { border-color: #fa412d; }
  .car-blunder-replay { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; min-width: 0; padding: 4px 6px; border: none;
    border-radius: 8px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .car-blunder-replay:hover { background: #34322f; }
  .car-replay-hint { color: #8b8987; font-size: 12px; }
  .car-blunder-move { min-width: 76px; padding: 3px 8px; border-radius: 6px; background: #fa412d; color: #fff; font-weight: 800; font-variant-numeric: tabular-nums; text-align: center; }
  .car-blunder-game { display: grid; min-width: 0; }
  .car-blunder-opponent { overflow: hidden; color: #d0cfcc; text-overflow: ellipsis; white-space: nowrap; }
  .car-blunder-date { color: #8b8987; font-size: 12px; white-space: nowrap; }
  .car-blunder-drop { color: #ff7769; font-weight: 700; font-variant-numeric: tabular-nums; }
  .car-blunder a { color: #a3d160; font-weight: 600; text-decoration: none; white-space: nowrap; }
  .car-blunder a:hover { text-decoration: underline; }
  .car-openings { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .car-openings th { padding: 4px 0; color: #a7a6a2; font-size: 12px; font-weight: 600; text-align: left; }
  .car-openings td { padding: 7px 0; border-top: 1px solid #3a3835; }
  .car-openings :is(th, td):not(:first-child) { width: 80px; text-align: right; }
  .car-patterns-note { color: #8b8987; font-size: 12px; }
  @media (max-width: 640px) {
    .car-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .car-cards { grid-template-columns: minmax(0, 1fr); }
    .car-replay { grid-template-columns: minmax(0, 1fr); }
    .car-replay-list > .car-blunders { position: static; max-height: 360px; }
    .car-blunder-drop { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .car-patterns { animation: none; }
  }
`;

const HERO_PIECES: Record<string, string> = {
  'Time trouble': 'wK',
  'Missed chances': 'wQ',
  'Opening blunders': 'wP',
  'Middlegame blunders': 'wB',
  'Endgame blunders': 'wK',
};

function heading(text: string) {
  return createElement('h3', undefined, text);
}

type Accent = 'green' | 'blue' | 'amber' | 'red' | 'purple' | 'teal';


function card(title: string, wide: boolean, accent: Accent, ...content: Node[]) {
  const element = createElement('section', wide ? 'car-card car-card-wide' : 'car-card');
  element.dataset.accent = accent;
  element.append(heading(title), ...content);
  return element;
}

function bigNumber(value: string, unit?: string) {
  const element = createElement('p', 'car-big', value);
  if (unit) element.append(createElement('small', undefined, unit));
  return element;
}

function text(content: string) {
  return createElement('p', 'car-card-text', content);
}

function stat(label: string, value: string | Node, accent: Accent, ...details: string[]) {
  const item = createElement('div', 'car-stat');
  item.dataset.accent = accent;
  const term = createElement('dt', undefined, label);
  if (details.length > 0) term.append(createElement('span', 'car-stat-detail', details.join(' · ')));
  const description = createElement('dd');
  description.append(value);
  item.append(term, description);
  return item;
}

function recordValue({ win, draw, loss }: PatternReport['record']) {
  const value = createElement('span');
  value.append(
    createElement('span', 'car-record-win', String(win)),
    createElement('span', 'car-record-draw', '–'),
    createElement('span', 'car-record-draw', String(draw)),
    createElement('span', 'car-record-draw', '–'),
    createElement('span', 'car-record-loss', String(loss)),
  );
  return value;
}

function hero(tip: Tip, report: PatternReport) {
  const element = createElement('section', 'car-hero');
  element.setAttribute('aria-labelledby', 'car-hero-title');
  const icon = createElement('div', 'car-hero-icon');
  icon.setAttribute('aria-hidden', 'true');
  const hungPiece = report.hungPieces[0]?.piece;
  const code = tip.title === 'Hanging pieces' && hungPiece ? `w${hungPiece.toUpperCase()}` : (HERO_PIECES[tip.title] ?? 'wR');
  const image = createElement('img');
  image.alt = '';
  image.src = pieceImage(code) ?? '';
  icon.append(image);
  const content = createElement('div');
  const title = createElement('p', 'car-hero-title', tip.title);
  title.id = 'car-hero-title';
  content.append(createElement('p', 'car-hero-kicker', 'Your #1 focus'), title, createElement('p', undefined, tip.text));
  element.append(icon, content);
  return element;
}

function stats(report: PatternReport) {
  const list = createElement('dl', 'car-stats');
  const perGame = report.games > 0 ? (report.blunders / report.games).toFixed(1) : '0';
  const losses = report.record.loss;
  list.append(
    stat('Wins, draws, losses', recordValue(report.record), 'green'),
    stat('Blunders', String(report.blunders), 'red', `${perGame} per game`, `${report.mistakes} mistakes`),
    losses === 0
      ? stat('Losses with a blunder', '0', 'green', 'no losses')
      : stat('Losses with a blunder', `${report.lossesWithBlunder} of ${losses}`, report.lossesWithBlunder === 0 ? 'green' : 'red', `${percent(report.lossesWithBlunder, losses)}% of your losses`),
    stat('Clean games', String(report.cleanGames), 'green', 'with no blunders'),
  );
  return list;
}

function moreTips(tips: Tip[]) {
  const list = createElement('ul', 'car-more');
  for (const tip of tips) {
    const item = createElement('li');
    const content = createElement('p');
    content.append(createElement('strong', undefined, `${tip.title}. `), tip.text);
    item.append(content);
    list.append(item);
  }
  const section = createElement('section', 'car-card');
  section.dataset.accent = 'amber';
  section.append(heading('Also work on'), list);
  return section;
}

function phaseChart(report: PatternReport) {
  const list = createElement('ul', 'car-phases');
  for (const phase of PHASES) {
    const count = report.phases[phase];
    const share = percent(count, report.blunders);
    const row = createElement('li', 'car-phase');
    const track = createElement('div', 'car-phase-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = createElement('div', 'car-phase-bar');
    bar.style.width = `${share}%`;
    track.append(bar);
    row.append(createElement('span', 'car-phase-name', phase), track, createElement('span', 'car-phase-value', `${count} (${share}%)`));
    list.append(row);
  }
  return card('When you blunder', false, 'blue', list);
}

function timeTrouble(report: PatternReport) {
  if (report.timedBlunders === 0) return card('Time trouble', false, 'amber', text('These games have no clock times, so time trouble could not be checked.'));
  return card(
    'Time trouble',
    false,
    'amber',
    bigNumber(`${percent(report.lowTimeBlunders, report.timedBlunders)}%`, 'of blunders'),
    text(`${report.lowTimeBlunders} of ${report.timedBlunders} blunders came when you had less than ${percent(LOW_TIME_SHARE, 1)}% of your time remaining.`),
  );
}

function hangingPieces(report: PatternReport) {
  const total = report.hungPieces.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) return card('Hanging pieces', false, 'red', bigNumber('0'), text('None of your blunders left a piece free to take. Nice.'));
  const chips = createElement('ul', 'car-pieces');
  for (const { piece, count } of report.hungPieces) {
    const chip = createElement('li', 'car-piece-chip');
    const image = createElement('img');
    image.alt = '';
    image.src = pieceImage(`w${piece.toUpperCase()}`) ?? '';
    chip.append(image, `${pieceName(piece)} ×${count}`);
    chips.append(chip);
  }
  return card(
    'Hanging pieces',
    false,
    'red',
    bigNumber(String(total), `of ${report.blunders} blunders`),
    chips,
    text('These moves left a piece where your opponent could take it for free.'),
  );
}

function missedChancesText(missed: number) {
  if (missed === 0) return 'You punished every one.';
  return missed === 1 ? 'The other time, you gave the chance back.' : `The other ${missed} times, you gave the chance back.`;
}

function missedChances(report: PatternReport) {
  if (report.opponentBlunders === 0) return card('Punishing blunders', false, 'purple', text('Your opponents made no blunders in these games.'));
  return card(
    'Punishing blunders',
    false,
    'purple',
    bigNumber(`${report.punishedBlunders} of ${report.opponentBlunders}`),
    text(`of your opponents' blunders, you made them pay. ${missedChancesText(report.opponentBlunders - report.punishedBlunders)}`),
  );
}

function moveText({ moveNumber, playerIsWhite, san }: CostlyBlunder) {
  return `${moveNumber}${playerIsWhite ? '.' : '...'} ${san}`;
}

const playedOn = (playedAt: number) => new Date(playedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function blunderReplays(report: PatternReport) {
  const board = createMiniBoard({ coordinates: true });
  const winChange = createWinChange();
  const boardColumn = createElement('div', 'car-replay-board');
  const why = createElement('div', 'car-why');
  why.setAttribute('aria-live', 'polite');
  const game = createElement('ul', 'car-replay-game');
  boardColumn.append(board.element, game, winChange.element);
  const list = createElement('ol', 'car-blunders');
  const buttons: HTMLButtonElement[] = [];

  function explain(blunder: CostlyBlunder) {
    const head = createElement('p', 'car-why-head');
    head.append(createElement('strong', 'car-blunder-move', `${moveText(blunder)}??`), createElement('span', undefined, `−${Math.round(blunder.drop)}% win chance`));
    game.replaceChildren(
      ...[`vs ${blunder.opponent}`, ...(blunder.playedAt === null ? [] : [playedOn(blunder.playedAt)]), ...blunderTags(blunder)].map((tag) => createElement('li', undefined, tag)),
    );
    why.replaceChildren(head, createElement('p', 'car-why-reason', blunder.reason));
    if (blunder.better) why.append(createElement('p', 'car-why-better', blunder.better));
  }

  function replay(blunder: CostlyBlunder, button: HTMLButtonElement) {
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
    explain(blunder);
    board.playReplay(
      { ...blunder, blackAtBottom: !blunder.playerIsWhite, move: `${moveText(blunder)}??` },
      { onLand: () => winChange.show(blunder.winBefore, blunder.drop) },
    );
  }

  for (const blunder of report.blundersByCost) {
    const row = createElement('li', 'car-blunder');
    const button = createElement('button', 'car-blunder-replay');
    button.type = 'button';
    const date = blunder.playedAt === null ? null : playedOn(blunder.playedAt);
    button.setAttribute('aria-label', `Replay ${moveText(blunder)} against ${blunder.opponent}${date ? ` on ${date}` : ''}, which cost ${Math.round(blunder.drop)}% win chance`);
    const game = createElement('span', 'car-blunder-game');
    game.append(createElement('span', 'car-blunder-opponent', `vs ${blunder.opponent}`));
    if (date) game.append(createElement('span', 'car-blunder-date', date));
    button.append(createElement('span', 'car-blunder-move', moveText(blunder)), game, createElement('span', 'car-blunder-drop', `−${Math.round(blunder.drop)}%`));
    button.onclick = () => replay(blunder, button);
    buttons.push(button);
    row.append(button);
    if (blunder.url) {
      const link = createElement('a', undefined, 'Open game ↗');
      link.href = blunder.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `Open the game against ${blunder.opponent}, where you played ${moveText(blunder)} (opens in a new tab)`);
      row.append(link);
    }
    list.append(row);
  }

  const listColumn = createElement('div', 'car-replay-list');
  listColumn.append(list);
  const side = createElement('div', 'car-replay-side');
  side.append(why, createElement('p', 'car-replay-hint', 'Pick a blunder to replay it and see why it was a blunder.'), listColumn);
  const layout = createElement('div', 'car-replay');
  layout.append(boardColumn, side);
  const [first] = report.blundersByCost;
  if (first) replay(first, buttons[0]);
  const title = report.blundersByCost.length === 1 ? 'Your blunder' : `All ${report.blundersByCost.length} blunders, costliest first`;
  return { element: card(title, true, 'red', layout), stop: board.cancel };
}

function openingsTable(report: PatternReport) {
  if (report.openings.length === 0) return card('Openings you played', true, 'teal', text('Chess.com did not name the openings in these games.'));
  const table = createElement('table', 'car-openings');
  const headerRow = createElement('tr');
  for (const title of ['Opening', 'Games']) {
    const cell = createElement('th', undefined, title);
    cell.scope = 'col';
    headerRow.append(cell);
  }
  const tableHead = createElement('thead');
  tableHead.append(headerRow);
  const body = createElement('tbody');
  for (const opening of report.openings) {
    const row = createElement('tr');
    row.append(createElement('td', undefined, opening.name), createElement('td', undefined, String(opening.games)));
    body.append(row);
  }
  table.append(tableHead, body);
  return card('Openings you played', true, 'teal', table);
}

export function createPatternsReport(report: PatternReport) {
  const element = createElement('div', 'car-patterns');
  element.tabIndex = -1;
  const [topTip, ...otherTips] = focusTips(report);
  if (topTip) element.append(hero(topTip, report));
  element.append(stats(report));
  if (otherTips.length > 0) element.append(moreTips(otherTips));
  const cards = createElement('div', 'car-cards');
  let stop = () => {};
  if (report.blunders > 0) {
    const replays = blunderReplays(report);
    stop = replays.stop;
    cards.append(phaseChart(report), timeTrouble(report), hangingPieces(report), missedChances(report), replays.element);
  } else {
    cards.append(missedChances(report));
  }
  cards.append(openingsTable(report));
  element.append(
    cards,
    createElement(
      'p',
      'car-patterns-note',
      'A blunder lowers your winning chances by 20 points or more, and a mistake by 10 to 20, found by Stockfish in your browser and checked again at depth 16.',
    ),
  );
  return { element, stop };
}
