import type { MoveLabel } from './labels.ts';

export const OPEN_ENGINE_MESSAGE = 'chessAutoReview.openEngine';
export const REVIEW_PORT_NAME = 'chessAutoReview.stockfishReview';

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

export interface ReviewedMove {
  moveNumber: number;
  isWhiteMove: boolean;
  san: string;
  label: MoveLabel;
  explanation: string;
}

export interface StockfishReview {
  white: PlayerSummary;
  black: PlayerSummary;
  moves: ReviewedMove[];
}

export type ReviewUpdate =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; review: StockfishReview }
  | { type: 'error'; message: string };
