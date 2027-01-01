export const SortAction = {
  FIRST_A_THEN_B: -1,
  PRESERVE_ORDER: 0,
  FIRST_B_THEN_A: 1,
} as const;

export type SortAction = (typeof SortAction)[keyof typeof SortAction];
