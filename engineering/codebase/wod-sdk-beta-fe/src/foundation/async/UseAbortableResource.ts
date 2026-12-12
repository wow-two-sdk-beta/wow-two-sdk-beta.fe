import {
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import type { Result } from '../results';

/** The reactive state of one abortable load. */
export interface AbortableResource<T, F> {
  /** The last successful value, kept while a newer load runs; `null` before the first success. */
  readonly value: Readonly<ShallowRef<T | null>>;

  /** The failure of the latest load, or `null` once it succeeds or while it runs. */
  readonly failure: Readonly<ShallowRef<F | null>>;

  /** Whether the latest load is still running. */
  readonly pending: Readonly<ShallowRef<boolean>>;

  /** Starts the load again for the current source and resolves when that load settles; the latest call wins. */
  readonly reload: () => Promise<void>;
}

/**
 * Loads a value for `source` and keeps only the latest answer: a changed source or a `reload()` aborts the load in
 * flight and drops its late result, and disposing the scope aborts it too. It loads at once and on every source change.
 * A rejection that is not an abort reads as that load's failure, passed to `failure` as thrown.
 * ```ts
 * const { value, failure, pending } = useAbortableResource(
 *   () => props.userId,
 *   (id, signal) => client.get(`/users/${id}`, { signal, decode }),
 * );
 * ```
 */
export function useAbortableResource<TSource, T, F>(
  source: MaybeRefOrGetter<TSource>,
  load: (source: TSource, signal: AbortSignal) => Promise<Result<T, F>>,
): AbortableResource<T, F> {
  const value = shallowRef<T | null>(null);
  const failure = shallowRef<F | null>(null);
  const pending = shallowRef(false);
  let controller: AbortController | null = null;

  async function run(): Promise<void> {
    controller?.abort();
    const own = new AbortController();
    controller = own;
    pending.value = true;
    failure.value = null;

    let result: Result<T, F>;
    try {
      result = await load(toValue(source), own.signal);
    } catch (error) {
      if (own.signal.aborted) return;
      pending.value = false;
      failure.value = error as F;
      return;
    }

    if (own.signal.aborted) return;
    pending.value = false;
    if (result.ok) value.value = result.value;
    else failure.value = result.failure;
  }

  watch(() => toValue(source), run, { immediate: true });
  if (getCurrentScope()) {
    onScopeDispose(() => {
      controller?.abort();
      pending.value = false;
    });
  }

  return { value, failure, pending, reload: run };
}
