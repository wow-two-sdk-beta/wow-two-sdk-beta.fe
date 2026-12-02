import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';
import { SurfaceBlur, SurfaceStyle } from '@src/foundation/styles';

// `SurfaceStyle` and `SurfaceBlur` name utilities in `src/index.css`; a component reads a style by member, so a member
// that drifts from its utility paints nothing and no type error shows it.

const sdkCss = fileURLToPath(new URL('../../../../src/index.css', import.meta.url));
const tailwindCss = createRequire(import.meta.url).resolve('tailwindcss/index.css');
const source = readFileSync(sdkCss, 'utf8');
const tailwindTheme = readFileSync(resolve(dirname(tailwindCss), 'theme.css'), 'utf8');

const styles = Object.entries(SurfaceStyle);
const blurs = Object.entries(SurfaceBlur);
const sizedBlurs = blurs.filter(([, name]) => name !== SurfaceBlur.Default);

/** The sizes of Tailwind's `--blur-*` scale (`xs`, `sm`, … `3xl`). */
const blurScale = [...tailwindTheme.matchAll(/^\s*--blur-([\w-]+):/gm)].map((match) => match[1]!);

let css: string;

beforeAll(async () => {
  const compiler = await compile(`@import '${sdkCss}';`, {
    base: dirname(sdkCss),
    async loadStylesheet(id, base) {
      const path = id === 'tailwindcss' ? tailwindCss : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  css = compiler.build([...styles, ...blurs].map(([, name]) => name));
});

describe('SurfaceStyle', () => {
  it.each(styles)('%s is the @utility %s in index.css', (_member, name) => {
    expect(source).toMatch(new RegExp(`^@utility ${name} \\{`, 'm'));
    expect(css).toMatch(new RegExp(`^\\s*\\.${name} \\{`, 'm'));
  });

  it('names every style once, in the surface-* family', () => {
    const names = styles.map(([, name]) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^surface-[a-z]+(-[a-z]+)?$/);
  });
});

describe('SurfaceBlur', () => {
  it('names the theme blur as the static @utility surface-blur', () => {
    expect(SurfaceBlur.Default).toBe('surface-blur');
    expect(source).toMatch(/^@utility surface-blur \{/m);
    expect(css).toMatch(/^\s*\.surface-blur \{/m);
  });

  it('names exactly the sizes of Tailwind’s --blur-* scale, so the functional @utility serves every member', () => {
    expect(sizedBlurs.map(([, name]) => name.replace('surface-blur-', '')).sort()).toEqual([...blurScale].sort());
    expect(source).toMatch(/^@utility surface-blur-\* \{/m);
  });

  it.each(sizedBlurs)('%s compiles to a blur of its own --blur-* step', (_member, name) => {
    const size = name.replace('surface-blur-', '');
    expect(css).toMatch(new RegExp(`^\\s*\\.${name} \\{[^}]*backdrop-filter: blur\\(var\\(--blur-${size}\\)\\)`, 'm'));
  });
});
