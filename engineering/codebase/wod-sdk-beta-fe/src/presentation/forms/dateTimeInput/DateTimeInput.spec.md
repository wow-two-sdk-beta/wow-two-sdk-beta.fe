# DateTimeInput

Renders a typed `YYYY-MM-DD HH:MM` field with a `CalendarPicker` plus hour/minute popover on its button.

Source: [DateTimeInput.vue](DateTimeInput.vue).

Public import: `import { DateTimeInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                             | Required | Default              | Meaning                                                                                                                                                                                                                                                                                                                                       |
| -------------- | -------------------------------- | -------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`         | `InputSize`                      | no       | —                    | The control size.                                                                                                                                                                                                                                                                                                                             |
| `state`        | `InputState`                     | no       | —                    | The validity surface.                                                                                                                                                                                                                                                                                                                         |
| `border`       | `InputBorder`                    | no       | —                    | The border weight.                                                                                                                                                                                                                                                                                                                            |
| `ring`         | `InputRing`                      | no       | —                    | The focus-ring weight.                                                                                                                                                                                                                                                                                                                        |
| `modelValue`   | `Temporal.PlainDateTime \| null` | no       | —                    | The value, controlled. The `v-model` binding target. `null` is the cleared state.                                                                                                                                                                                                                                                             |
| `defaultValue` | `Temporal.PlainDateTime \| null` | no       | —                    | The initial value when uncontrolled.                                                                                                                                                                                                                                                                                                          |
| `min`          | `Temporal.PlainDateTime \| null` | no       | —                    | The earliest selectable wall-clock instant.                                                                                                                                                                                                                                                                                                   |
| `max`          | `Temporal.PlainDateTime \| null` | no       | —                    | The latest selectable wall-clock instant.                                                                                                                                                                                                                                                                                                     |
| `isNative`     | `boolean`                        | no       | `false`              | Renders a bare `<input type="datetime-local">` and drops the popover. Opt-in only. The browser owns that control's picker panel — it cannot be themed, so it lands a system-chrome popup in the middle of a design-system form. Reach for it when the platform picker is the point (a mobile-first form wanting the OS wheels, for instance). |
| `native`       | `boolean`                        | no       | —                    | Deprecated — use `isNative`; removed next release.                                                                                                                                                                                                                                                                                            |
| `minuteStep`   | `number`                         | no       | `5`                  | The minute interval offered in the popover. Default 5; also sets the native step in seconds.                                                                                                                                                                                                                                                  |
| `placeholder`  | `string`                         | no       | `'YYYY-MM-DD HH:MM'` | The empty-state text. Ignored when `native` — that control renders its own mask.                                                                                                                                                                                                                                                              |
| `name`         | `string`                         | no       | —                    | The hidden input name; when set, a hidden input ships the ISO value with form submission.                                                                                                                                                                                                                                                     |
| `id`           | `string`                         | no       | —                    | The control's id. Auto-filled from `FormControl` context when omitted.                                                                                                                                                                                                                                                                        |
| `isDisabled` | `boolean` | no | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`. |
| `disabled` | `boolean` | no | `undefined` | Deprecated alias of `isDisabled`; removed next release. |
| `isRequired` | `boolean` | no | `undefined` | The required state. Falls back to the surrounding field's `isRequired`. |
| `required` | `boolean` | no | `undefined` | Deprecated alias of `isRequired`; removed next release. |

## Emits

| Event               | Signature                                                       | Meaning                                                                    |
| ------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: Temporal.PlainDateTime \| null];` | Fires when the reader types or picks a date and time — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

`readonly` inherits Field context and blocks typing, native changes and picker actions. Disabled native mirrors are omitted from submission; read-only values remain included. `form` reaches the named mirror. Calendar/display labels follow LocaleProvider unless explicitly overridden; canonical typed and wire formats remain stable.

## Editing guarantees

Minute steps must be integer values from 1 through 60; invalid steps use the default five-minute interval. Native time steps use the same interval in seconds. Boundary and current minutes remain selectable even when off-step. Time selection enforces `min`/`max`; date-time selection clamps a newly picked boundary day to its valid time window. Invalid typed values revert without an update.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.

## Behavior

- A blur or Enter commits the typed text: unchanged text, or a date and time equal to the model, emits nothing, so a value with seconds survives a tab through the field. Text that does not parse, or is outside `min` and `max`, stays in the field, sets `aria-invalid` and emits `invalid(draft)`; editing clears the mark. A value with seconds shows as `YYYY-MM-DD HH:MM:SS`. `isNative`: a half-typed value (`badInput`) is left to the reader, and custom, range and step validity never rewrite the value.
