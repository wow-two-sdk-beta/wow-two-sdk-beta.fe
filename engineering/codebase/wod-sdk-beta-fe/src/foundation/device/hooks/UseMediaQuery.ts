import { onMounted, onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

/** Subscribes to one media query and reports its initial browser value. */
export function subscribeMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const list = window.matchMedia(query);
  const listener = (event: MediaQueryListEvent): void => onChange(event.matches);
  list.addEventListener('change', listener);
  onChange(list.matches);
  return () => list.removeEventListener('change', listener);
}

/** @internal The query's answer now; `false` without a `window` to ask. */
function matchesNow(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(query).matches;
}

/**
 * Reactively follow a CSS media query. Pass a query string like
 * `'(min-width: 768px)'` or `'(prefers-reduced-motion: reduce)'`, or a ref /
 * getter when the query itself changes.
 *
 * The ref holds the browser's answer from setup on, and `false` on the server, so a server-rendered tree that
 * branches on it can differ from its first client render. It follows changes from mount until its scope is disposed.
 */
export function useMediaQuery(query: MaybeRefOrGetter<string>): Readonly<ShallowRef<boolean>> {
  const matches = shallowRef(matchesNow(toValue(query)));

  let dispose: (() => void) | undefined;
  function unsubscribe(): void {
    dispose?.();
    dispose = undefined;
  }
  function subscribe(): void {
    unsubscribe();
    dispose = subscribeMediaQuery(toValue(query), (value) => {
      matches.value = value;
    });
  }
  onMounted(subscribe);
  // A changed query is a new subscription; `subscribe` drops the old listener first.
  watch(() => toValue(query), subscribe);
  onScopeDispose(unsubscribe);

  return matches;
}
