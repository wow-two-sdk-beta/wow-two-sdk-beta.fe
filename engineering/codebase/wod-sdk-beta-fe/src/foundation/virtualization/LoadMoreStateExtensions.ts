/* Reads a load-more state. */

import { LoadMoreState } from './LoadMoreModels';

/** Contains the readers of a `LoadMoreState`. */
export const LoadMoreStateExtensions = {
  /** Whether the first read came back with a collection to show: any state but `FirstLoad` and `Unavailable`. */
  isSettled(state: LoadMoreState): boolean {
    return state !== LoadMoreState.FirstLoad && state !== LoadMoreState.Unavailable;
  },
} as const;
