# Tag

Renders a pill with an optional close button, shown only when the consumer binds `@close`.

Source: [Tag.vue](Tag.vue).

Public import: `import { Tag } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The close button stays a 16px box in the dense pill; under a coarse pointer an invisible 44px square centred on it (`pointer-coarse:after:`) takes the tap, so the pill keeps its height.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `TagVariant` | no | — | The color treatment. |
| `size` | `Size` | no | `'sm'` | The size step: `sm` (compact, content height) · `md` (`h-7`) · `lg` (`h-8`); `xs` and `xl` draw `sm`. |
| `shape` | `TagShape` | no | `'default'` | The silhouette: `default` · `pill` (fully rounded ends). |
| `closeLabel` | `string` | no | `'Remove'` | The accessible label for the close button. Default `"Remove"`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `close` | `close: [];` | Fires when the close (×) button is clicked. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | See the declared signature. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.regression.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.regression.dom.test.ts), [InputInteraction.dom.test.ts](../../../../tests/unit/presentation/forms/InputInteraction.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
