export interface EngineScore {
  kind: 'cp' | 'mate';
  value: number;
}

interface ScoredMove {
  accuracy: number;
  weight: number;
}

const MAX_CENTIPAWNS = 1000;
const WIN_PERCENT_SLOPE = 0.00368208;
const MIN_WINDOW = 2;
const MAX_WINDOW = 8;
const MIN_WEIGHT = 0.5;
const MAX_WEIGHT = 12;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function sideToMoveCentipawns(score: EngineScore): number {
  if (score.kind === 'mate') return score.value > 0 ? MAX_CENTIPAWNS : -MAX_CENTIPAWNS;
  return clamp(score.value, -MAX_CENTIPAWNS, MAX_CENTIPAWNS);
}

export function whiteCentipawns(score: EngineScore, whiteToMove: boolean): number {
  return whiteToMove ? sideToMoveCentipawns(score) : -sideToMoveCentipawns(score);
}

export function winPercent(centipawns: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-WIN_PERCENT_SLOPE * centipawns)) - 1);
}

export function moveAccuracy(winBefore: number, winAfter: number): number {
  if (winAfter >= winBefore) return 100;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * (winBefore - winAfter)) - 3.166924740191411;
  return clamp(raw + 1, 0, 100);
}

function standardDeviation(values: number[]) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
}

function moveWeights(whiteWinPercents: number[]) {
  const windowSize = clamp(Math.floor(whiteWinPercents.length / 10), MIN_WINDOW, MAX_WINDOW);
  const firstWindow = whiteWinPercents.slice(0, windowSize);
  const windows = Array.from({ length: Math.max(0, Math.min(windowSize, whiteWinPercents.length) - 2) }, () => firstWindow);
  for (let start = 0; start + windowSize <= whiteWinPercents.length; start++) {
    windows.push(whiteWinPercents.slice(start, start + windowSize));
  }
  return windows.map((window) => clamp(standardDeviation(window), MIN_WEIGHT, MAX_WEIGHT));
}

export function gameAccuracy(whiteWinPercents: number[], whiteMovesFirst: boolean): { white: number | null; black: number | null } {
  const weights = moveWeights(whiteWinPercents);
  const moves: Record<'white' | 'black', ScoredMove[]> = { white: [], black: [] };
  for (let ply = 0; ply + 1 < whiteWinPercents.length; ply++) {
    const isWhiteMove = (ply % 2 === 0) === whiteMovesFirst;
    const before = isWhiteMove ? whiteWinPercents[ply] : 100 - whiteWinPercents[ply];
    const after = isWhiteMove ? whiteWinPercents[ply + 1] : 100 - whiteWinPercents[ply + 1];
    moves[isWhiteMove ? 'white' : 'black'].push({ accuracy: moveAccuracy(before, after), weight: weights[ply] });
  }
  const combine = (list: ScoredMove[]) => {
    if (list.length === 0) return null;
    const weighted = list.reduce((sum, move) => sum + move.accuracy * move.weight, 0) / list.reduce((sum, move) => sum + move.weight, 0);
    const harmonic = list.length / list.reduce((sum, move) => sum + 1 / move.accuracy, 0);
    return (weighted + harmonic) / 2;
  };
  return { white: combine(moves.white), black: combine(moves.black) };
}
