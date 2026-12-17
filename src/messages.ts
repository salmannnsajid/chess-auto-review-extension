import type { MoveLabel } from './labels.ts';
import type { Blunder, PatternReport } from './patterns.ts';

export const OPEN_ENGINE_MESSAGE = 'chessAutoReview.openEngine';
export const REVIEW_PORT_NAME = 'chessAutoReview.stockfishReview';
export const PATTERNS_PORT_NAME = 'chessAutoReview.recurringBlunders';

export interface ReviewRequest {
  moveList: string;
  startFen?: string;
  whiteName: string;
  blackName: string;
}

export interface PlayerSummary {
  name: string;
  accuracy: number | null;
  counts: Record<MoveLabel, number>;
}

export interface BoardMove {
  from: string;
  to: string;
}

export interface LineMove {
  san: string;
  played: BoardMove;
  fenAfter: string;
}

export interface ReviewedMove {
  moveNumber: number;
  isWhiteMove: boolean;
  san: string;
  label: MoveLabel;
  evalAfter: string;
  whiteWinAfter: number;
  bestMove: string | null;
  line: LineMove[];
  fenAfter: string;
  played: BoardMove;
  better: BoardMove | null;
}

export interface StockfishReview {
  startFen: string;
  startEval: string;
  startWhiteWin: number;
  white: PlayerSummary;
  black: PlayerSummary;
  moves: ReviewedMove[];
}

export type ReviewUpdate =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; review: StockfishReview }
  | { type: 'error'; message: string };

export type GameResult = 'win' | 'draw' | 'loss';

export interface ScanGame {
  moveList: string;
  startFen?: string;
  playerIsWhite: boolean;
  opening: string | null;
  clocks: number[];
  startingSeconds: number | null;
  result: GameResult;
  opponent: string;
  url: string | null;
  playedAt: number | null;
}

export interface PatternRequest {
  games: ScanGame[];
}

export type PatternUpdate =
  | { type: 'position'; game: number; fen: string }
  | { type: 'blunder'; game: number; blunder: Blunder }
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; report: PatternReport }
  | { type: 'error'; message: string };
