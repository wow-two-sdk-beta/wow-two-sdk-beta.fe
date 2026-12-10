import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { surfaceVariants } from '@src/foundation/styles';
import { SurfaceLayout } from '@src/presentation/layout';
import { normalizeColor, normalizeColors } from '../../../support/CssColors';
import '@src/index.css';

// `surface-frost` and `surface-tint` stand on their own: a plain element with the class, no component, takes the look,
// and the `--frost-*` / `--tint-*` knobs tune it from `:root` or any subtree. Their defaults are palette steps, so
// `--frost-color` and `--shade-color` re-tint them too. Forced colours replace fills and borders by design.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

const knobs = [
  '--frost-fill',
  '--frost-edge',
  '--frost-text',
  '--tint-shade',
  '--tint-wash',
  '--tint-edge',
  '--tint-text',
  '--frost-color',
  '--shade-color',
];

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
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

/** The painted look of an element, every colour in the one `rgb(a)` form. */
function look(element: HTMLElement) {
  const style = getComputedStyle(element);
  return {
    fill: normalizeColor(style.backgroundColor),
    image: normalizeColors(style.backgroundImage),
    edge: normalizeColor(style.borderTopColor),
    width: style.borderTopWidth,
    line: style.borderTopStyle,
    text: normalizeColor(style.color),
    blur: style.backdropFilter,
  };
}

const wash = 'linear-gradient(rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.2))';

describe.skipIf(isForcedColors)('surface-frost on a plain element', () => {
  it('draws a 20% light fill and a 40% light edge, white text, no shade image and no blur', () => {
    expect(look(put('surface-frost'))).toEqual({
      fill: 'rgba(255, 255, 255, 0.2)',
      image: 'none',
      edge: 'rgba(255, 255, 255, 0.4)',
      width: '1px',
      line: 'solid',
      text: 'rgb(255, 255, 255)',
      blur: 'none',
    });
  });

  it('keeps a dashed or dotted line style', () => {
    expect(look(put('surface-frost border-dashed')).line).toBe('dashed');
    expect(look(put('surface-frost border-dotted')).line).toBe('dotted');
  });

  it.each([
    ['--frost-fill', 'fill'],
    ['--frost-edge', 'edge'],
    ['--frost-text', 'text'],
  ] as const)('reads %s on a wrapper, as any CSS colour', (knob, part) => {
    const wrapperNode = put('', document.body, `${knob}: rgb(255 0 0 / 50%)`);
    const painted = look(put('surface-frost', wrapperNode));
    expect(painted[part]).toBe('rgba(255, 0, 0, 0.5)');
    const untouched = look(put('surface-frost'));
    expect(untouched[part]).not.toBe('rgba(255, 0, 0, 0.5)');
    // The knobs of the other parts keep their defaults.
    const others = (['fill', 'edge', 'text'] as const).filter((other) => other !== part);
    for (const other of others) expect(painted[other]).toBe(untouched[other]);
  });

  it('reads a knob set on :root, and a subtree beats it', () => {
    document.documentElement.style.setProperty('--frost-fill', 'rgb(255 255 255 / 30%)');
    expect(look(put('surface-frost')).fill).toBe('rgba(255, 255, 255, 0.3)');
    const inner = put('surface-frost', put('', document.body, '--frost-fill: rgb(255 255 255 / 60%)'));
    expect(look(inner).fill).toBe('rgba(255, 255, 255, 0.6)');
  });

  it('follows --frost-color through its default fill and edge, not through its text', () => {
    const painted = look(put('surface-frost', put('', document.body, '--frost-color: rgb(255 0 0)')));
    expect(painted.fill).toBe('rgba(255, 0, 0, 0.2)');
    expect(painted.edge).toBe('rgba(255, 0, 0, 0.4)');
    expect(painted.text).toBe('rgb(255, 255, 255)');
  });

  it('does not read the tint knobs', () => {
    const wrapperNode = put('', document.body, '--tint-shade: red; --tint-wash: red; --tint-edge: red');
    expect(look(put('surface-frost', wrapperNode))).toEqual(look(put('surface-frost')));
  });
});

describe.skipIf(isForcedColors)('surface-tint on a plain element', () => {
  it('lays a 20% light wash and a 40% light edge over a 40% shade, white text, no blur', () => {
    expect(look(put('surface-tint'))).toEqual({
      fill: 'rgba(0, 0, 0, 0.4)',
      image: wash,
      edge: 'rgba(255, 255, 255, 0.4)',
      width: '1px',
      line: 'solid',
      text: 'rgb(255, 255, 255)',
      blur: 'none',
    });
  });

  it('keeps a dashed or dotted line style', () => {
    expect(look(put('surface-tint border-dashed')).line).toBe('dashed');
    expect(look(put('surface-tint border-dotted')).line).toBe('dotted');
  });

  it.each([
    ['--tint-shade', 'fill'],
    ['--tint-edge', 'edge'],
    ['--tint-text', 'text'],
  ] as const)('reads %s on a wrapper, as any CSS colour', (knob, part) => {
    const wrapperNode = put('', document.body, `${knob}: rgb(255 0 0 / 50%)`);
    const painted = look(put('surface-tint', wrapperNode));
    expect(painted[part]).toBe('rgba(255, 0, 0, 0.5)');
    const untouched = look(put('surface-tint'));
    expect(untouched[part]).not.toBe('rgba(255, 0, 0, 0.5)');
    const others = (['fill', 'edge', 'text', 'image'] as const).filter((other) => other !== part);
    for (const other of others) expect(painted[other]).toBe(untouched[other]);
  });

  it('reads --tint-wash on a wrapper, in both stops of the wash', () => {
    const painted = look(put('surface-tint', put('', document.body, '--tint-wash: hotpink')));
    expect(painted.image).toBe('linear-gradient(rgb(255, 105, 180), rgb(255, 105, 180))');
    expect(painted.fill).toBe('rgba(0, 0, 0, 0.4)');
  });

  it('reads a knob set on :root, and a subtree beats it', () => {
    document.documentElement.style.setProperty('--tint-shade', 'rgb(0 0 0 / 60%)');
    expect(look(put('surface-tint')).fill).toBe('rgba(0, 0, 0, 0.6)');
    const inner = put('surface-tint', put('', document.body, '--tint-shade: rgb(0 0 0 / 80%)'));
    expect(look(inner).fill).toBe('rgba(0, 0, 0, 0.8)');
  });

  it('follows --shade-color and --frost-color through its default shade, wash and edge', () => {
    const wrapperNode = put('', document.body, '--shade-color: rgb(0 0 128); --frost-color: rgb(255 0 0)');
    const painted = look(put('surface-tint', wrapperNode));
    expect(painted.fill).toBe('rgba(0, 0, 128, 0.4)');
    expect(painted.image).toBe('linear-gradient(rgba(255, 0, 0, 0.2), rgba(255, 0, 0, 0.2))');
    expect(painted.edge).toBe('rgba(255, 0, 0, 0.4)');
    expect(painted.text).toBe('rgb(255, 255, 255)');
  });

  it('does not read the frost knobs', () => {
    const wrapperNode = put('', document.body, '--frost-fill: red; --frost-edge: red; --frost-text: red');
    expect(look(put('surface-tint', wrapperNode))).toEqual(look(put('surface-tint')));
  });
});

describe.skipIf(isForcedColors)('the tint and frost surface variants', () => {
  it('paints tint from surfaceVariants on a plain element', () => {
    const painted = look(put(surfaceVariants({ variant: 'tint' })));
    expect(painted.fill).toBe('rgba(0, 0, 0, 0.4)');
    expect(painted.image).toBe(wash);
    expect(painted.edge).toBe('rgba(255, 255, 255, 0.4)');
  });

  it('paints frost from surfaceVariants on a plain element', () => {
    const painted = look(put(surfaceVariants({ variant: 'frost' })));
    expect(painted.fill).toBe('rgba(255, 255, 255, 0.2)');
    expect(painted.image).toBe('none');
  });

  it.each(['neutral', 'primary', 'danger', 'success', 'warning', 'info'] as const)(
    'no %s tone paints over tint or frost',
    (tone) => {
      const tint = look(put(surfaceVariants({ variant: 'tint', tone })));
      expect(tint.fill).toBe('rgba(0, 0, 0, 0.4)');
      expect(tint.text).toBe('rgb(255, 255, 255)');
      const frost = look(put(surfaceVariants({ variant: 'frost', tone })));
      expect(frost.fill).toBe('rgba(255, 255, 255, 0.2)');
      expect(frost.text).toBe('rgb(255, 255, 255)');
    },
  );

  it('paints tint through SurfaceLayout', () => {
    wrapper = mount(SurfaceLayout, {
      props: { variant: 'tint' },
      slots: { default: 'over an image' },
      attachTo: document.body,
    });
    const painted = look(wrapper.element as HTMLElement);
    expect(painted.fill).toBe('rgba(0, 0, 0, 0.4)');
    expect(painted.image).toBe(wash);
    expect(painted.edge).toBe('rgba(255, 255, 255, 0.4)');
    expect(painted.blur).toBe('none');
  });

  it('paints frost through SurfaceLayout', () => {
    wrapper = mount(SurfaceLayout, {
      props: { variant: 'frost' },
      slots: { default: 'on a dark panel' },
      attachTo: document.body,
    });
    const painted = look(wrapper.element as HTMLElement);
    expect(painted.fill).toBe('rgba(255, 255, 255, 0.2)');
    expect(painted.image).toBe('none');
    expect(painted.blur).toBe('none');
  });
});
