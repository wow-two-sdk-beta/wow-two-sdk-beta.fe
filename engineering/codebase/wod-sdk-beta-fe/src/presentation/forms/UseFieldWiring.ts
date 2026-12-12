import { inject, provide, type InjectionKey } from 'vue';
import { useFormControl, type FormControlContextValue } from '../../foundation/primitives';

const FieldWiringClaimedKey: InjectionKey<boolean> = Symbol('wod.fieldWiringClaimed');

/**
 * Claims the surrounding `Field`'s id, `aria-labelledby`, `aria-describedby`, invalid and required wiring for the
 * calling control and everything inside it, so the field's id lands on exactly one element.
 *
 * Returns the field context when the caller is the field's control, `undefined` outside a `Field` or when an
 * enclosing control (a `SelectPicker` hosting a `ListboxPicker`, a `DatePicker` hosting a `CalendarPicker`) has
 * already claimed it. The context is a live-getter object: read fields off it, never destructure.
 */
export function useFieldWiring(): FormControlContextValue | undefined {
  const field = useFormControl();
  if (inject(FieldWiringClaimedKey, false)) return undefined;
  provide(FieldWiringClaimedKey, true);
  return field ?? undefined;
}

/** Claims the field's wiring for a host whose own element carries it, so the controls it embeds stay unwired. */
export function claimFieldWiring(): void {
  provide(FieldWiringClaimedKey, true);
}
