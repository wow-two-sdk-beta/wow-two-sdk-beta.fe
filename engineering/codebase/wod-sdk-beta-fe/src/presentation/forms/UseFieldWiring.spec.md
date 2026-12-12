# UseFieldWiring

Gives one control the surrounding `Field`'s id, `aria-labelledby`, `aria-describedby`, invalid and required state.

Source: [UseFieldWiring.ts](UseFieldWiring.ts). Internal: not exported from the barrel.

## Contract

- `useFieldWiring()` returns the field context for the first control that calls it inside a `Field`, and provides a claim to everything below it. A nested control that calls it gets `undefined`.
- `claimFieldWiring()` provides the claim without reading the context, for a host whose own element carries the wiring (a trigger, a text input) and whose panel embeds controls that must stay unwired.
- Outside a `Field` both give nothing. The disabled and read-only flags are not part of the claim: every control still reads them from `useFormControl()`.
- A caller's own `id`, `aria-labelledby` or `aria-describedby` is bound after the wiring and wins.
