export const MOVE_LABELS = ['Brilliant', 'Great', 'Best', 'Excellent', 'Good', 'Inaccuracy', 'Mistake', 'Miss', 'Blunder'] as const;
export type MoveLabel = (typeof MOVE_LABELS)[number];
