# @wod-beta/ui

> ⚠️ **Beta-forever.** No semver, no API stability, no graduation roadmap. Ship fast, fix-forward.

Cross-project React UI library for the WoD ecosystem. Lives in this single repo until the platform layer below it stabilizes; only then distill into a clean `@wod-sdk/ui`.

## Install

```bash
pnpm add @wod-beta/ui
```

## Use

```tsx
import { Button } from '@wod-beta/ui';
import '@wod-beta/ui/styles.css';
```

Subpath imports for tree-shake-friendly consumption:

```tsx
import { Button } from '@wod-beta/ui/actions';
import { wodPreset } from '@wod-beta/ui/tailwind';
import { cn } from '@wod-beta/ui/utils';
```

## Develop

```bash
pnpm install
pnpm storybook       # component catalog at localhost:6006
pnpm playground      # vite sandbox
pnpm build           # tsup bundle
pnpm typecheck
pnpm lint            # ESLint with boundary enforcement
```

## Layout

- `src/tokens` `src/tailwind` `src/utils` `src/hooks` `src/icons` — **foundation** (no upward deps)
- `src/actions` `src/display` `src/feedback` `src/forms` `src/layout` — **domains** (foundation OK; sibling domains BLOCKED by ESLint)

See `docs/architecture.md` for the layering rule and `docs/component-standard.md` for the per-component spec template every new component fills out before code.

## License

MIT
