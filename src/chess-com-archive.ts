import type { GameResult, ScanGame } from './messages.ts';
import { clockSeconds, openingName, startingSeconds } from './patterns.ts';

export const TIME_CLASSES = ['bullet', 'blitz', 'rapid', 'daily'] as const;
export type TimeClass = (typeof TIME_CLASSES)[number];
export type TimeClassChoice = TimeClass | 'all';

const API_ROOT = 'https://api.chess.com/pub/player';
export const MONTHS_SEARCHED = 12;
const STANDARD_RULES = 'chess';
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,25}$/;
const GAME_URL_PREFIX = 'https://www.chess.com/game/';
const DRAW_RESULTS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : null);

export const isValidUsername = (username: string) => USERNAME_PATTERN.test(username);

function gameResult(result: string | null): GameResult {
  if (result === 'win') return 'win';
  return result && DRAW_RESULTS.has(result) ? 'draw' : 'loss';
}

export function parseArchiveGame(data: unknown, username: string, timeClass: TimeClassChoice): ScanGame | null {
  if (!isRecord(data) || data.rules !== STANDARD_RULES || !isRecord(data.white) || !isRecord(data.black)) return null;
  const moveList = text(data.tcn);
  const gameTimeClass = text(data.time_class);
  if (!moveList || (timeClass !== 'all' && gameTimeClass !== timeClass)) return null;
  const player = username.toLowerCase();
  const playerIsWhite = text(data.white.username)?.toLowerCase() === player;
  if (!playerIsWhite && text(data.black.username)?.toLowerCase() !== player) return null;
  const startFen = text(data.initial_setup);
  const ecoUrl = text(data.eco);
  const url = text(data.url);
  const [playerSide, opponent] = playerIsWhite ? [data.white, data.black] : [data.black, data.white];
  return {
    moveList,
    startFen: startFen || undefined,
    playerIsWhite,
    opening: ecoUrl ? openingName(ecoUrl) : null,
    clocks: clockSeconds(text(data.pgn) ?? ''),
    startingSeconds: startingSeconds(text(data.time_control) ?? ''),
    result: gameResult(text(playerSide.result)),
    opponent: text(opponent.username) ?? 'Opponent',
    url: url?.startsWith(GAME_URL_PREFIX) ? url : null,
    playedAt: typeof data.end_time === 'number' ? data.end_time * 1000 : null,
  };
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { credentials: 'omit' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Chess.com answered ${response.status}`);
  return response.json();
}

export async function loadRecentGames(username: string, timeClass: TimeClassChoice, count: number): Promise<ScanGame[] | null> {
  const playerUrl = `${API_ROOT}/${encodeURIComponent(username.toLowerCase())}`;
  const archives = await fetchJson(`${playerUrl}/games/archives`);
  if (!isRecord(archives) || !Array.isArray(archives.archives)) return null;
  const months = archives.archives.filter((url): url is string => typeof url === 'string' && url.startsWith(`${playerUrl}/games/`)).reverse().slice(0, MONTHS_SEARCHED);

  const games: ScanGame[] = [];
  for (const month of months) {
    const data = await fetchJson(month);
    const monthGames = isRecord(data) && Array.isArray(data.games) ? data.games : [];
    for (const raw of [...monthGames].reverse()) {
      const game = parseArchiveGame(raw, username, timeClass);
      if (game) games.push(game);
      if (games.length === count) return games;
    }
  }
  return games;
}
