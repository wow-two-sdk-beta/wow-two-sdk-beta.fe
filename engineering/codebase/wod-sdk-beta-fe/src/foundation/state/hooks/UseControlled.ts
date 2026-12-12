import {
  computed,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
  type WritableComputedRef,
} from 'vue';

interface UseControlledOptions<T> {
  controlled: MaybeRefOrGetter<T | undefined>;
  default: MaybeRefOrGetter<T>;
  onChange?: (value: T) => void;
}

/** The controlled/uncontrolled handle — a writable value plus the explicit setter it delegates to. */
export interface ControlledValue<T> {
  /**
   * The resolved value. Writable: `value.value = next` runs the same path as `setValue(next)`,
   * so it drops straight into `v-model`. A writable computed rather than a plain ref because the
   * controlled branch must never keep its own copy of the value.
   */
  readonly value: WritableComputedRef<T>;

  /** Sets the next value — updates internal state when uncontrolled, and emits `onChange` only for a distinct value. */
  readonly setValue: (value: T) => void;

  /** True while `controlled` resolves to a defined value. */
  readonly isControlled: boolean;

  /** Requests the original default through the same ownership path as user edits. */
  readonly reset: () => void;
}

/**
 * Standard controlled/uncontrolled pattern: a defined `controlled` value owns the state. See `UseControlled.spec.md`.
 *
 * `default` is read once, at setup: it seeds the own state and is what the control returns to when the owner clears.
 */
export function useControlled<T>({
  controlled,
  default: defaultValue,
  onChange,
}: UseControlledOptions<T>): ControlledValue<T> {
  // Cast: `shallowRef`'s return type is a conditional over an unresolved `T`, which leaves
  // `.value` unassignable until `T` is known. The cast pins it to the shape it always has here.
  const seed = toValue(defaultValue);
  const own = shallowRef(seed) as ShallowRef<T>;
  const external = (): T | undefined => toValue(controlled);

  // An owner that clears its value hands the control back to the default, never to a stale own edit.
  watch(
    external,
    (next, previous) => {
      if (next === undefined && previous !== undefined) own.value = seed;
    },
    { flush: 'sync' },
  );

  const setValue = (next: T): void => {
    if (Object.is(value.value, next)) return;
    if (external() === undefined) own.value = next;
    onChange?.(next);
  };

  const value = computed<T>({
    get: () => {
      const owner = external();
      return owner === undefined ? own.value : owner;
    },
    set: setValue,
  });

  return {
    value,
    setValue,
    get isControlled() {
      return external() !== undefined;
    },
    reset: () => setValue(seed),
  };
}
