import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';

// The palette steps are `@theme inline`: a generated utility carries the knob chain itself, so `--frost-color` /
// `--shade-color` on any subtree re-tints it. A plain `@theme` token would emit `var(--color-frost-N)`, resolved once
// on `:root`, and a subtree's override would never reach it. The browser file of this name proves the colours.

const sdkCss = fileURLToPath(new URL('../../../../src/index.css', import.meta.url));
const tailwindCss = createRequire(import.meta.url).resolve('tailwindcss/index.css');
const source = readFileSync(sdkCss, 'utf8');

const steps = Array.from({ length: 21 }, (_, index) => index * 5);

let css: string;

beforeAll(async () => {
  const compiler = await compile(`@import '${sdkCss}';`, {
    base: dirname(sdkCss),
    async loadStylesheet(id, base) {
      const path = id === 'tailwindcss' ? tailwindCss : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  css = compiler.build([
    'bg-frost-0',
    'bg-frost-35',
    'bg-shade-100',
    'border-frost-40',
    'text-frost-80',
    'from-shade-80',
    'via-frost-50',
    'surface-frost',
    'surface-tint',
  ]);
});

/** The rule body of a compiled class, or of the whole sheet when `selector` is omitted. */
function rule(selector: string): string {
  const start = css.indexOf(`.${selector} {`);
  expect(start, `${selector} compiled`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('\n  }', start) + 4);
}

describe('the palette declaration', () => {
  it.each([
    ['frost', 'frost-color', '#fff'],
    ['shade', 'shade-color', '#000'],
  ] as const)('declares %s in 21 steps, every 5 from 0 to 100, over the %s knob', (family, knob, base) => {
    const declared = [...source.matchAll(new RegExp(`--color-${family}-(\\d+): ([^;]+);`, 'g'))];
    expect(declared.map(([, step]) => Number(step))).toEqual(steps);
    for (const [, step, value] of declared) {
      expect(value).toBe(`color-mix(in srgb, var(--${knob}, ${base}) ${step}%, transparent)`);
    }
  });

  it('declares the steps in an inline theme block', () => {
    const block = source.slice(source.indexOf('@theme inline {\n  --color-frost-0'));
    expect(block.slice(0, block.indexOf('\n}'))).toContain('--color-shade-100');
  });

  it('keeps no tint palette word', () => {
    expect(source).not.toMatch(/--color-tint/);
    expect(source).not.toMatch(/(bg|border|text|from|via|to)-tint-\d/);
  });
});

describe('the generated utilities', () => {
  it.each([
    ['bg-frost-0', 'background-color', 'frost-color', '#fff', 0],
    ['bg-frost-35', 'background-color', 'frost-color', '#fff', 35],
    ['bg-shade-100', 'background-color', 'shade-color', '#000', 100],
    ['border-frost-40', 'border-color', 'frost-color', '#fff', 40],
    ['text-frost-80', 'color', 'frost-color', '#fff', 80],
    ['from-shade-80', '--tw-gradient-from', 'shade-color', '#000', 80],
    ['via-frost-50', '--tw-gradient-via', 'frost-color', '#fff', 50],
  ] as const)('%s carries the knob chain at the use site', (name, property, knob, base, step) => {
    const body = rule(name);
    expect(body).toContain(`${property}: color-mix(in srgb, var(--${knob}, ${base}) ${step}%, transparent)`);
    expect(body).not.toMatch(/var\(--color-(frost|shade)-/);
  });

  it('emits no step as a root variable a subtree could not override', () => {
    expect(css).not.toMatch(/--color-(frost|shade)-\d+:/);
  });
});

describe('the styles', () => {
  it('surface-frost reads its knobs over palette steps that follow --frost-color', () => {
    const body = rule('surface-frost');
    expect(body).toContain('var(--frost-fill, color-mix(in srgb, var(--frost-color, #fff) 20%, transparent))');
    expect(body).toContain('var(--frost-edge, color-mix(in srgb, var(--frost-color, #fff) 40%, transparent))');
    expect(body).toContain('color: var(--frost-text, #fff)');
    expect(body).toContain('border-style: var(--tw-border-style, solid)');
    expect(body).not.toContain('backdrop-filter');
  });

  it('surface-tint reads its knobs over palette steps that follow --shade-color and --frost-color', () => {
    const body = rule('surface-tint');
    expect(body).toContain('var(--tint-shade, color-mix(in srgb, var(--shade-color, #000) 40%, transparent))');
    const wash = 'var(--tint-wash, color-mix(in srgb, var(--frost-color, #fff) 20%, transparent))';
    expect(body.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')).toContain(`linear-gradient(${wash}, ${wash})`);
    expect(body).toContain('var(--tint-edge, color-mix(in srgb, var(--frost-color, #fff) 40%, transparent))');
    expect(body).toContain('color: var(--tint-text, #fff)');
    expect(body).toContain('border-style: var(--tw-border-style, solid)');
    expect(body).not.toContain('backdrop-filter');
  });
});
