/** Defines the SearchInput silhouette. */
export const SearchInputShape = {
  /** Refers to the control's own corner radius. */
  Default: 'default',
  /** Refers to fully rounded ends — a pill-shaped search field. */
  Pill: 'pill',
} as const;

export type SearchInputShape = (typeof SearchInputShape)[keyof typeof SearchInputShape];
