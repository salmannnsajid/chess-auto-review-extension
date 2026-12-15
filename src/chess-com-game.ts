import type { ReviewRequest } from './messages.ts';

export interface GameAddress {
  kind: 'live' | 'daily';
  id: string;
}

const GAME_PAGE_PATTERN = /^\/(?:analysis\/)?game\/(?:(live|daily)\/)?(\d+)(?:\/|$)/;
const UNFINISHED_RESULT = '*';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const textOr = (value: unknown, fallback: string) => (typeof value === 'string' && value ? value : fallback);

export function gameOnPage(pathname: string): GameAddress | null {
  const match = GAME_PAGE_PATTERN.exec(pathname);
  return match ? { kind: match[1] === 'daily' ? 'daily' : 'live', id: match[2] } : null;
}

export function parseFinishedGame(data: unknown): ReviewRequest | null {
  const game = isRecord(data) ? data.game : null;
  if (!isRecord(game) || typeof game.moveList !== 'string' || !game.moveList || !isRecord(game.pgnHeaders)) return null;
  const headers = game.pgnHeaders;
  if (typeof headers.Result !== 'string' || headers.Result === UNFINISHED_RESULT || headers.Variant !== undefined) return null;
  return {
    moveList: game.moveList,
    startFen: typeof headers.FEN === 'string' ? headers.FEN : undefined,
    whiteName: textOr(headers.White, 'White'),
    blackName: textOr(headers.Black, 'Black'),
  };
}

export async function loadFinishedGame({ kind, id }: GameAddress): Promise<ReviewRequest | null> {
  try {
    const response = await fetch(`/callback/${kind}/game/${id}`, { credentials: 'same-origin' });
    return response.ok ? parseFinishedGame(await response.json()) : null;
  } catch {
    return null;
  }
}
