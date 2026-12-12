# useControlled

Source: [UseControlled.ts](UseControlled.ts).

## Ownership

The value is controlled while `controlled` resolves to a defined value; `null` is a value, `undefined` is not.
Ownership follows the value, not the setup: `const x = ref<string>()` bound with `v-model="x"` starts `undefined`,
and a later write to `x` reaches the control. While `controlled` is `undefined` the control owns its state, seeded
from `default` (read once at setup); when an owner clears its value the control returns to `default`.

The rule is not "the prop is present in the vnode props", as `defineModel` decides: wrappers forward absent props
as present `undefined` (`v-bind="props"`), so a presence rule would freeze every wrapped control that is meant to
stay uncontrolled.

## Setting

`setValue` skips an equal value. Uncontrolled: it stores the value and calls `onChange`. Controlled: it only calls
`onChange`, and the owner decides. `reset()` requests the original `default` through the same path.
A parent that holds `undefined` and ignores `onChange` therefore still sees the edit; a parent that must refuse an
edit holds a defined value.
