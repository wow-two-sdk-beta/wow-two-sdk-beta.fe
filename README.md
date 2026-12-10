# wod-sdk-beta.fe

> ⚠️ **Beta-forever.** No semver, no API stability, no graduation roadmap. Ship fast, fix-forward.

The WoD fe sdk: Vue 3 components, application adapters and browser capabilities, published as
`@wod-beta/fe` (npm name `ui-vue` through `0.0.17`).

| Package | Code dir | State |
|---|---|---|
| `@wod-beta/fe` (Vue) | [`engineering/codebase/wod-sdk-beta-fe/`](engineering/codebase/wod-sdk-beta-fe/) | published by `release-fe.yml` |
| `@wod-beta/ui` (React) | [`engineering/codebase/wod-front-beta-sdk/`](engineering/codebase/wod-front-beta-sdk/) | parked, unpublished |

## Install

```bash
pnpm add @wod-beta/fe vue
```

Entries, optional peers and the runtime support matrix: the [package README](engineering/codebase/wod-sdk-beta-fe/README.md).

## Develop

Commands run from the package dir; the repository root is not a pnpm package.

```bash
cd engineering/codebase/wod-sdk-beta-fe
pnpm install
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build && pnpm check:package
```

Layout and rules: [`CLAUDE.md`](CLAUDE.md) and [`engineering/engineering.md`](engineering/engineering.md).

## License

MIT
