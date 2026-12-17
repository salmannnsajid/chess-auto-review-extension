import type { PieceSymbol } from 'chess.js';
import { blunderReason } from './blunder-reason.ts';
import { labelByDrop, sacrificedPiece } from './classify.ts';
import type { GameResult, ScanGame } from './messages.ts';
import { winForSideToMove, type PlayedGame, type PositionEvaluation } from './review.ts';

export const PHASES = ['opening', 'middlegame', 'endgame'] as const;
export type Phase = (typeof PHASES)[number];
export type HangablePiece = Exclude<PieceSymbol, 'p' | 'k'>;

export interface Blunder {
  phase: Phase;
  lowOnTime: boolean | null;
  hungPiece: HangablePiece | null;
  winBefore: number;
  drop: number;
  moveNumber: number;
  san: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  reason: string;
  better: string | null;
}

export interface GameFindings {
  playerIsWhite: boolean;
  opening: string | null;
  result: GameResult;
  opponent: string;
  url: string | null;
  playedAt: number | null;
  blunders: Blunder[];
  mistakes: number;
  opponentBlunders: number;
  punishedBlunders: number;
}

export interface OpeningPlayed {
  name: string;
  games: number;
}

export interface CostlyBlunder extends Blunder {
  playerIsWhite: boolean;
  opponent: string;
  url: string | null;
  playedAt: number | null;
}

export interface PatternReport {
  games: number;
  record: Record<GameResult, number>;
  lossesWithBlunder: number;
  cleanGames: number;
  blunders: number;
  mistakes: number;
  phases: Record<Phase, number>;
  timedBlunders: number;
  lowTimeBlunders: number;
  hungPieces: { piece: HangablePiece; count: number }[];
  opponentBlunders: number;
  punishedBlunders: number;
  openings: OpeningPlayed[];
  blundersByCost: CostlyBlunder[];
}

export interface Tip {
  title: string;
  text: string;
}

export const LOW_TIME_SHARE = 0.1;
const OPENING_LAST_MOVE = 10;
const ENDGAME_MAX_PIECES = 6;
const OPENING_NAME_ENDINGS = new Set(['Opening', 'Defense', 'Game', 'Gambit', 'Attack', 'System', 'Countergambit']);
const CLOCK_PATTERN = /\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g;
const LIVE_TIME_CONTROL_PATTERN = /^(\d+)(?:\+\d+)?$/;
const MINOR_AND_MAJOR_PIECES = /[nbrqNBRQ]/g;

export function gamePhase(fen: string): Phase {
  const [placement, , , , , fullMove] = fen.split(' ');
  if ((placement.match(MINOR_AND_MAJOR_PIECES) ?? []).length <= ENDGAME_MAX_PIECES) return 'endgame';
  return Number(fullMove) <= OPENING_LAST_MOVE ? 'opening' : 'middlegame';
}

export function openingName(ecoUrl: string): string | null {
  const slug = ecoUrl.split('/openings/')[1]?.split(/[?#]/)[0];
  if (!slug) return null;
  const words: string[] = [];
  for (const word of decodeURIComponent(slug).split('-')) {
    if (/[\d.]/.test(word)) break;
    words.push(word);
    if (OPENING_NAME_ENDINGS.has(word)) break;
  }
  return words.length > 0 ? words.join(' ') : null;
}

export function clockSeconds(pgn: string): number[] {
  return [...pgn.matchAll(CLOCK_PATTERN)].map(([, hours, minutes, seconds]) => Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds));
}

export function startingSeconds(timeControl: string): number | null {
  const match = LIVE_TIME_CONTROL_PATTERN.exec(timeControl);
  return match ? Number(match[1]) : null;
}

const dropAt = (evaluations: PositionEvaluation[], ply: number) =>
  Math.max(0, winForSideToMove(evaluations[ply].score) - (100 - winForSideToMove(evaluations[ply + 1].score)));

export function positionsToConfirm(game: PlayedGame, evaluations: PositionEvaluation[], playerIsWhite: boolean): number[] {
  const playerColor = playerIsWhite ? 'w' : 'b';
  return game.moves.flatMap((move, ply) => (move.color === playerColor && labelByDrop(dropAt(evaluations, ply)) === 'Blunder' ? [ply, ply + 1] : []));
}

export function findBlunders(game: PlayedGame, evaluations: PositionEvaluation[], scanGame: ScanGame): GameFindings {
  const playerColor = scanGame.playerIsWhite ? 'w' : 'b';
  const clocks = scanGame.clocks.length === game.moves.length ? scanGame.clocks : null;
  const lowTimeLimit = clocks && scanGame.startingSeconds !== null ? scanGame.startingSeconds * LOW_TIME_SHARE : null;
  const drops = game.moves.map((_, ply) => dropAt(evaluations, ply));
  const labels = drops.map(labelByDrop);

  const blunders: Blunder[] = [];
  let mistakes = 0;
  let opponentBlunders = 0;
  let punishedBlunders = 0;
  game.moves.forEach((move, ply) => {
    if (move.color !== playerColor) return;
    if (ply > 0 && labels[ply - 1] === 'Blunder') {
      opponentBlunders++;
      if (labels[ply] !== 'Mistake' && labels[ply] !== 'Blunder') punishedBlunders++;
    }
    if (labels[ply] === 'Mistake') mistakes++;
    if (labels[ply] !== 'Blunder') return;
    const hungPiece = sacrificedPiece(game.fens[ply], game.fens[ply + 1], move);
    blunders.push({
      phase: gamePhase(game.fens[ply]),
      lowOnTime: clocks && lowTimeLimit !== null ? clocks[ply] < lowTimeLimit : null,
      hungPiece: hungPiece === 'p' || hungPiece === 'k' ? null : hungPiece,
      winBefore: winForSideToMove(evaluations[ply].score),
      drop: drops[ply],
      moveNumber: Number(game.fens[ply].split(' ')[5]),
      san: move.san,
      from: move.from,
      to: move.to,
      fenBefore: game.fens[ply],
      fenAfter: game.fens[ply + 1],
      ...blunderReason(game.fens[ply], game.fens[ply + 1], evaluations[ply], evaluations[ply + 1], move.san),
    });
  });

  return {
    playerIsWhite: scanGame.playerIsWhite,
    opening: scanGame.opening,
    result: scanGame.result,
    opponent: scanGame.opponent,
    url: scanGame.url,
    playedAt: scanGame.playedAt,
    blunders,
    mistakes,
    opponentBlunders,
    punishedBlunders,
  };
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);


function openingsPlayed(findings: GameFindings[]): OpeningPlayed[] {
  const counts = new Map<string, number>();
  for (const { opening } of findings) if (opening !== null) counts.set(opening, (counts.get(opening) ?? 0) + 1);
  return [...counts]
    .map(([name, games]) => ({ name, games }))
    .sort((first, second) => second.games - first.games || first.name.localeCompare(second.name));
}

function blundersByCost(findings: GameFindings[]): CostlyBlunder[] {
  return findings
    .flatMap((game) =>
      game.blunders.map((blunder) => ({ ...blunder, playerIsWhite: game.playerIsWhite, opponent: game.opponent, url: game.url, playedAt: game.playedAt })),
    )
    .sort((first, second) => second.drop - first.drop);
}

export function summarisePatterns(findings: GameFindings[]): PatternReport {
  const blunders = findings.flatMap((game) => game.blunders);
  const phases = Object.fromEntries(PHASES.map((phase) => [phase, blunders.filter((blunder) => blunder.phase === phase).length])) as Record<Phase, number>;
  const hungCounts = new Map<HangablePiece, number>();
  for (const { hungPiece } of blunders) {
    if (hungPiece) hungCounts.set(hungPiece, (hungCounts.get(hungPiece) ?? 0) + 1);
  }
  const countResult = (result: GameResult) => findings.filter((game) => game.result === result).length;
  return {
    games: findings.length,
    record: { win: countResult('win'), draw: countResult('draw'), loss: countResult('loss') },
    lossesWithBlunder: findings.filter((game) => game.result === 'loss' && game.blunders.length > 0).length,
    cleanGames: findings.filter((game) => game.blunders.length === 0).length,
    blunders: blunders.length,
    mistakes: sum(findings.map((game) => game.mistakes)),
    phases,
    timedBlunders: blunders.filter((blunder) => blunder.lowOnTime !== null).length,
    lowTimeBlunders: blunders.filter((blunder) => blunder.lowOnTime === true).length,
    hungPieces: [...hungCounts].map(([piece, count]) => ({ piece, count })).sort((first, second) => second.count - first.count),
    opponentBlunders: sum(findings.map((game) => game.opponentBlunders)),
    punishedBlunders: sum(findings.map((game) => game.punishedBlunders)),
    openings: openingsPlayed(findings),
    blundersByCost: blundersByCost(findings),
  };
}

const PIECE_NAMES: Record<HangablePiece, string> = { n: 'knight', b: 'bishop', r: 'rook', q: 'queen' };
const PHASE_ADVICE: Record<Phase, string> = {
  opening: 'Learn the main ideas of the openings you play, so you are not guessing in the first moves.',
  middlegame: 'Solve a few tactics puzzles every day, and look for checks, captures and threats before each move.',
  endgame: 'Study basic endgames such as king and pawn and rook endings, and use your king actively.',
};
const PATTERN_TIP_MIN_SHARE = 0.25;
const PHASE_TIP_MIN_SHARE = 0.5;
const MISSED_CHANCES_MIN_OPPORTUNITIES = 3;
const MISSED_CHANCES_MIN_SHARE = 0.4;

export const pieceName = (piece: HangablePiece) => PIECE_NAMES[piece];
export const percent = (part: number, whole: number) => Math.round((part / whole) * 100);
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function blunderTags({ phase, hungPiece, lowOnTime }: Blunder) {
  const tags = [capitalise(phase)];
  if (hungPiece) tags.push(`Left your ${pieceName(hungPiece)} hanging`);
  if (lowOnTime) tags.push('Low on time');
  return tags;
}
const times = (count: number) => (count === 1 ? 'once' : `${count} times`);

export function focusTips(report: PatternReport): Tip[] {
  if (report.games === 0) return [];
  if (report.blunders === 0) return [{ title: 'Clean play', text: 'No blunders in these games. Keep playing the way you are.' }];
  const ranked: (Tip & { strength: number })[] = [];
  const hung = sum(report.hungPieces.map(({ count }) => count));
  const hungShare = hung / report.blunders;
  if (hungShare >= PATTERN_TIP_MIN_SHARE) {
    ranked.push({
      title: 'Hanging pieces',
      text: `${hung} of your ${report.blunders} blunders left a piece free to take, most often a ${pieceName(report.hungPieces[0].piece)}. Before every move, check what your opponent can capture.`,
      strength: hungShare / PATTERN_TIP_MIN_SHARE,
    });
  }
  const lowTimeShare = report.timedBlunders > 0 ? report.lowTimeBlunders / report.timedBlunders : 0;
  if (lowTimeShare >= PATTERN_TIP_MIN_SHARE) {
    ranked.push({
      title: 'Time trouble',
      text: `${report.lowTimeBlunders} of your blunders came when you had less than ${percent(LOW_TIME_SHARE, 1)}% of your time remaining. Move faster early on so you have time at the end.`,
      strength: lowTimeShare / PATTERN_TIP_MIN_SHARE,
    });
  }
  const [topPhase] = [...PHASES].sort((first, second) => report.phases[second] - report.phases[first]);
  const phaseShare = report.phases[topPhase] / report.blunders;
  if (phaseShare >= PHASE_TIP_MIN_SHARE) {
    ranked.push({
      title: `${capitalise(topPhase)} blunders`,
      text: `${percent(report.phases[topPhase], report.blunders)}% of your blunders happen in the ${topPhase}. ${PHASE_ADVICE[topPhase]}`,
      strength: phaseShare / PHASE_TIP_MIN_SHARE,
    });
  }
  const missedShare = report.opponentBlunders > 0 ? 1 - report.punishedBlunders / report.opponentBlunders : 0;
  if (report.opponentBlunders >= MISSED_CHANCES_MIN_OPPORTUNITIES && missedShare >= MISSED_CHANCES_MIN_SHARE) {
    ranked.push({
      title: 'Missed chances',
      text: `Your opponents blundered ${report.opponentBlunders} times, and you made them pay only ${times(report.punishedBlunders)}. After every move they make, ask what it allows before you reply.`,
      strength: missedShare / MISSED_CHANCES_MIN_SHARE,
    });
  }
  if (ranked.length === 0) {
    return [{ title: 'No single pattern', text: 'Your blunders are spread out, with nothing standing out. Keep reviewing your games one at a time to find what went wrong.' }];
  }
  return ranked.sort((first, second) => second.strength - first.strength).map(({ title, text }) => ({ title, text }));
}
