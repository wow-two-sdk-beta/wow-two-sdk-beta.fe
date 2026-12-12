import type { ShallowRef } from 'vue';

import { useMediaQuery, type MediaQueryOptions } from './UseMediaQuery';

/**
 * Returns a ref that is `true` when the user has requested reduced motion via
 * OS settings. Components should short-circuit looping/transitional animations
 * to a static final state when it is `true`. `false` on the server and in the first client render, or
 * `options.initialValue`; the OS setting from mount on.
 */
export function useReducedMotion(options?: MediaQueryOptions): Readonly<ShallowRef<boolean>> {
  return useMediaQuery('(prefers-reduced-motion: reduce)', options);
}
