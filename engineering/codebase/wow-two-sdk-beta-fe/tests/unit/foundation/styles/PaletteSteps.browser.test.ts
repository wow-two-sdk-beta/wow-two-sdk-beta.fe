import { afterEach, describe, expect, it } from 'vitest';
import { normalizeColor, normalizeColors } from '../../../support/CssColors';
import '@src/index.css';

// The palette steps are `@theme inline` colours: a utility carries `color-mix(in srgb, var(--frost-color, #fff) N%,
// transparent)` itself, so `--frost-color` / `--shade-color` on `:root` or on any subtree re-tints every step below.
// Forced colours replace fills and borders by design.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

// Written out, because Tailwind finds a class only as a literal in the source.
const frostSteps = [
  'bg-frost-0',
  'bg-frost-5',
  'bg-frost-10',
  'bg-frost-15',
  'bg-frost-20',
  'bg-frost-25',
  'bg-frost-30',
  'bg-frost-35',
  'bg-frost-40',
  'bg-frost-45',
  'bg-frost-50',
  'bg-frost-55',
  'bg-frost-60',
  'bg-frost-65',
  'bg-frost-70',
  'bg-frost-75',
  'bg-frost-80',
  'bg-frost-85',
  'bg-frost-90',
  'bg-frost-95',
  'bg-frost-100',
] as const;
const shadeSteps = [
  'bg-shade-0',
  'bg-shade-5',
  'bg-shade-10',
  'bg-shade-15',
  'bg-shade-20',
  'bg-shade-25',
  'bg-shade-30',
  'bg-shade-35',
  'bg-shade-40',
  'bg-shade-45',
  'bg-shade-50',
  'bg-shade-55',
  'bg-shade-60',
  'bg-shade-65',
  'bg-shade-70',
  'bg-shade-75',
  'bg-shade-80',
  'bg-shade-85',
  'bg-shade-90',
  'bg-shade-95',
  'bg-shade-100',
] as const;

const knobs = ['--frost-color', '--shade-color'];

afterEach(() => {
  document.body.innerHTML = '';
  for (const knob of knobs) document.documentElement.style.removeProperty(knob);
});

/** Appends an element with `className` to `parent` (the body by default) and returns it. */
function put(className: string, parent: HTMLElement = document.body, style = ''): HTMLElement {
  const node = document.createElement('div');
  node.className = className;
  if (style) node.setAttribute('style', style);
  parent.append(node);
  return node;
}

/** The computed background colour of an element with `className`, in the one `rgb(a)` form. */
function fill(className: string, parent?: HTMLElement): string {
  return normalizeColor(getComputedStyle(put(className, parent)).backgroundColor);
}

describe.skipIf(isForcedColors)('the palette steps', () => {
  it('computes the lightest and darkest steps', () => {
    expect(fill('bg-frost-0')).toBe('transparent');
    expect(fill('bg-shade-0')).toBe('transparent');
    expect(fill('bg-frost-100')).toBe('rgb(255, 255, 255)');
    expect(fill('bg-shade-100')).toBe('rgb(0, 0, 0)');
  });

  it('computes a step between, white and black at that percent', () => {
    expect(fill('bg-frost-35')).toBe('rgba(255, 255, 255, 0.35)');
    expect(fill('bg-shade-65')).toBe('rgba(0, 0, 0, 0.65)');
  });

  it.each(frostSteps)('%s is white at its percent', (name) => {
    const percent = Number(name.slice('bg-frost-'.length));
    expect(fill(name)).toBe(
      percent === 0 ? 'transparent' : percent === 100 ? 'rgb(255, 255, 255)' : `rgba(255, 255, 255, ${percent / 100})`,
    );
  });

  it.each(shadeSteps)('%s is black at its percent', (name) => {
    const percent = Number(name.slice('bg-shade-'.length));
    expect(fill(name)).toBe(
      percent === 0 ? 'transparent' : percent === 100 ? 'rgb(0, 0, 0)' : `rgba(0, 0, 0, ${percent / 100})`,
    );
  });

  it('feeds every colour utility, not only the fill', () => {
    const border = getComputedStyle(put('border border-frost-40 border-solid'));
    expect(normalizeColor(border.borderTopColor)).toBe('rgba(255, 255, 255, 0.4)');
    expect(normalizeColor(getComputedStyle(put('text-frost-80')).color)).toBe('rgba(255, 255, 255, 0.8)');
    const outline = getComputedStyle(put('outline outline-shade-50'));
    expect(normalizeColor(outline.outlineColor)).toBe('rgba(0, 0, 0, 0.5)');
    const gradient = getComputedStyle(put('bg-linear-to-r from-shade-80 via-frost-35 to-frost-0')).backgroundImage;
    const read = normalizeColors(gradient);
    expect(read).toContain('rgba(0, 0, 0, 0.8)');
    expect(read).toContain('rgba(255, 255, 255, 0.35)');
  });
});

describe.skipIf(isForcedColors)('the base knobs', () => {
  it('re-tints every frost step under a wrapper that sets --frost-color', () => {
    const wrapper = put('', document.body, '--frost-color: rgb(255 0 0)');
    expect(fill('bg-frost-20', wrapper)).toBe('rgba(255, 0, 0, 0.2)');
    expect(fill('bg-frost-100', wrapper)).toBe('rgb(255, 0, 0)');
    expect(fill('bg-frost-0', wrapper)).toBe('transparent');
    const edge = getComputedStyle(put('border border-frost-40 border-solid', wrapper)).borderTopColor;
    expect(normalizeColor(edge)).toBe('rgba(255, 0, 0, 0.4)');
    expect(normalizeColor(getComputedStyle(put('text-frost-80', wrapper)).color)).toBe('rgba(255, 0, 0, 0.8)');
    // A sibling outside the wrapper keeps the default white.
    expect(fill('bg-frost-20')).toBe('rgba(255, 255, 255, 0.2)');
  });

  it('re-tints every shade step under a wrapper that sets --shade-color', () => {
    const wrapper = put('', document.body, '--shade-color: rgb(0 0 128)');
    expect(fill('bg-shade-40', wrapper)).toBe('rgba(0, 0, 128, 0.4)');
    expect(fill('bg-shade-100', wrapper)).toBe('rgb(0, 0, 128)');
    expect(fill('bg-shade-40')).toBe('rgba(0, 0, 0, 0.4)');
  });

  it('keeps the two families apart', () => {
    const wrapper = put('', document.body, '--frost-color: rgb(255 0 0)');
    expect(fill('bg-shade-40', wrapper)).toBe('rgba(0, 0, 0, 0.4)');
    const other = put('', document.body, '--shade-color: rgb(0 0 128)');
    expect(fill('bg-frost-40', other)).toBe('rgba(255, 255, 255, 0.4)');
  });

  it('reads a knob set on :root, and a subtree beats it', () => {
    document.documentElement.style.setProperty('--frost-color', 'rgb(0 255 0)');
    expect(fill('bg-frost-50')).toBe('rgba(0, 255, 0, 0.5)');
    const inner = put('', document.body, '--frost-color: rgb(255 0 0)');
    expect(fill('bg-frost-50', inner)).toBe('rgba(255, 0, 0, 0.5)');
  });

  it('takes any CSS colour as the base', () => {
    const wrapper = put('', document.body, '--frost-color: hotpink; --shade-color: oklch(30% 0.1 250)');
    expect(fill('bg-frost-100', wrapper)).toBe('rgb(255, 105, 180)');
    const shade = getComputedStyle(put('bg-shade-100', wrapper)).backgroundColor;
    expect(normalizeColor(shade)).not.toBe('rgb(0, 0, 0)');
  });
});
