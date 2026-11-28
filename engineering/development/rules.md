# wow-two-sdk-beta.fe — Engineering Rules

*Last updated: 2026-11-28*

> Working rules for agents in this repo — repo-specific deltas only. Shared rules: wow-two-ws/conventions/.
> Planning: [`backlog.md`](../planning/backlog.md) and the newest [`version-track/`](../planning/version-track/) folder.

## Scope

- Product migration work (ForeverPin, `smart-qr`) belongs to the product repository, not this SDK lane.
- Engine-wrapping work follows `conventions/development/swappable-modules.md`.
- A new component ships source, spec, gallery fixture, focused DOM tests and the SSR/mount breadth cases, and
  passes the package gates.
- A renamed public prop keeps its old name one release as a deprecated alias.
- After a rename sweep, grep UI string literals for the old component names: earlier sweeps leaked them into
  labels (guard `RenameDamage.test.ts`).
- Behaviour tests for an untested component keep finding real defects (13 in the 2026-09-28 sweep); an
  "improve" pass starts there.

## Parallel lanes

- Parallel agents edit one working tree on one branch; disjoint file sets only, no worktrees.
- Fence each agent to its own files or directory — two agents editing one file lose writes.
- Run the package gates once per batch after the fan-out, never per agent.
- Re-measure with the item's own grep afterwards; an agent's self-report is not the verdict.
- A source inventory or smoke render does not prove every interaction; record reviewed groups, focused tests,
  gates and remaining limits separately.
- Agents stage scoped batches and commit under the repository's commit flag; the developer publishes and CI
  bumps `0.0.y`.

## Convention sweeps

- Run the convention gate per area first (delete port provenance, restated rules, usage examples), compact
  second, wrap third — wrapping first re-flows text the gate would have deleted.
- Measure line length with python3 `len()`: macOS `awk 'length>120'` counts bytes, and these files carry `—` `·` `→`.
- BSD `sed` ignores `\b` and still exits 0; use `perl -pi -e` and re-grep the old name.
- Keep four gates green after every area: `pnpm typecheck` (`vue-tsc` + `check-sfc`), `pnpm format:check`,
  `pnpm test`, `pnpm lint` at 0 errors.
- `check-sfc` has no substitute: moving `/* @vue-ignore */` above a multi-entry `extends` breaks it while every
  other gate passes.

## Pre-push gate

- Before any push touching `engineering/codebase/wow-two-sdk-beta-fe/`, run `pnpm gate` in the package directory. It
  runs the `release-fe` validation in Docker as CI does (Playwright image, `CI=true`): install, typecheck,
  lint, format, tests, build, playground build, playground smoke (430x900) and the packed consumer.
- It shows what the Mac cannot: Firefox, forced-colors Chromium, `hover: none` left behind by touch emulation, WebKit
  timing. `pnpm gate --help` lists the options; `--plan` prints the steps, changed files and test command, runs nothing.
- Platform: the host's own by default (`linux/arm64` on Apple Silicon, native). `--arch amd64` is CI's exact platform,
  under Rosetta: use it with `--ref` to reproduce a red CI run. Pull the image once per arch
  (`docker pull --platform linux/<arch> <image>`); the pnpm store volume is per arch.
- Tests: only the affected ones by default, `vitest related --run` across all projects over the src and test files
  changed vs `git merge-base HEAD origin/main` (`--since <ref>` sets another base): committed, uncommitted, untracked.
  A `src/` change adds the tests that read `src/` through `node:fs`. No changed src or test file skips the step.
- A changed install, config or global test input runs the full suite: `package.json` beyond `version`, the lockfile,
  vite/vitest/tsconfig/eslint/prettier configs, `tests/**` outside `*.test.ts`, `src/index.css`, the token files.
  `--full-tests` and `--ref` always run it; CI always runs everything.
- typecheck, lint and format run at once; then the tests run beside the build chain (build, then playground -> smoke
  beside package). Each step keeps its own `END` line and log section, and a failure names each failing step.
  build, playground and package get `NODE_OPTIONS=--max-old-space-size=4096` (vitest does not): CI builds alone with
  no flag; the gate needs it only because beside the tests `vite build` hit the container's ~2 GB default heap.
- CPUs: `--arch amd64` keeps CI's 4 to reproduce CI; native arm64 takes Docker's up to 8 so the tests and the chain
  do not slow each other. vitest then runs more workers than CI (7 vs 3): a CI-only timing flake needs `--arch amd64`.
- A checker runs it once, at medium effort, on the tree to push; the chat pushes only on `GATE PASS step=all`, whatever
  its `tests=affected|full|none`. The gate copies the working tree, uncommitted and untracked files included, so commit
  what the push needs first.
- The summary line names the log (`${TMPDIR:-/tmp}/fe-gate/gate-<timestamp>.log`), `tests=` and `arch=`. A red run's
  whole log goes to ONE agent, never a new agent per run.
- Builders run targeted tests only (`pnpm vitest run --project <name> <path>`); they never wait on the full suite
  or a CI watch.
- `--steps install,typecheck,lint,format` is the cheap subset (under a minute on arm64) and ends `partial=yes`, which
  is no push signal. One gate runs per host at a time.
- The image tag must equal the lockfile's playwright version; after a playwright bump, pull the new image per arch and
  update the default `GATE_IMAGE` in `scripts/ci-gate.sh`.

## Vue package

1. `vue-tsc` green is not buildable: `@vue/compiler-sfc` resolves `defineProps<T>()` with a narrower resolver.
   `scripts/check-sfc.mjs` runs the real `compileScript` over every SFC inside `pnpm typecheck`.
2. `VariantProps<typeof xVariants>` prop types break that resolver. Spell the union out and lock it with
   `AssertExact` (`presentation/layout/stack/Stack.vue`), or mark the heritage `/* @vue-ignore */`.
3. `defineOptions()` cannot reference a local const — it is hoisted outside `setup()`.
4. An optional `Boolean` prop with no default is cast to `false`; a tri-state boolean needs `x: undefined` in
   `withDefaults`. A wrapper that extends an inner input's props and forwards them (`v-bind="{ ...props }"`)
   defaults every inherited boolean to `undefined`, or it forwards `false` past the Field fallback and pins a
   boolean `modelValue` (guard `FieldWrappers.dom.test.ts`). `useId` is per app: mount id-comparing pairs in one app.
5. Use `inheritAttrs: false` + `cn(attrs.class)`, never `inheritAttrs: true` — fallthrough concatenates `class`
   without tailwind-merge, so consumer classes stop winning.
6. `vue/no-reserved-component-names` is off for `src/presentation/**`; no component is globally registered.
7. `VNodeChild`-typed props are Boolean-castable: an absent node prop arrives as `false`, so every
   `x !== undefined` guard reads truthy. Give each node-valued prop `default: undefined`.
8. A declared hyphenated prop is camelized (`'aria-label'` → `props.ariaLabel`). Keep `aria-*` as fallthrough
   attrs; relocate through `attrs['aria-label']` when an inner node needs it.
9. Chained listeners arrive as arrays in `attrs.onClick`; normalize before calling.
10. Every SFC carries a plain `<script lang="ts">` block (exported interfaces, `as const` enums) beside
    `<script setup lang="ts">`; a setup-only SFC trips `ignoreRestSiblings` on the
    `const { class: _class, ...others } = attrs` idiom. An empty exported props interface inline-disables
    `no-empty-object-type`.
11. A `TPath extends string` param widens to `string` in templates and slot payloads fall to `unknown`;
    constrain with `(keyof TValues & string) | (string & {})`.
12. Vue drops an event stamped in the millisecond its listener attached; DOM tests wait for `Date.now()` to
    advance after mounting (`MenuVector.dom.test.ts` `settle()`).
13. Dev builds keep template comments, so a template opening with `<!-- … -->` has a fragment root in dev only:
    `$el` is the empty anchor, fallthrough fails, and VTU `wrapper.element` reads the comment. `resolveElement`
    (`foundation/dom`) walks past the anchor (guard `FragmentRoots.test.ts`); tests query the element
    (`wrapper.get('span')`), not the wrapper root.

- Forward attrs in this order: `inheritAttrs: false` → own attrs → `v-bind="rest"` → own handlers last, each
  guarded by `if (event.defaultPrevented) return`.
- A callback whose presence picks an element or a role stays a prop, not an emit — Vue strips a declared
  emit's listener from `useAttrs()`.
- Nothing that is not shipped code goes inside the package: `tests/**` is typechecked and `src/**` is published.
- Back each state member and field slice with its own `computed`; raw getters wake every reader on every commit.
