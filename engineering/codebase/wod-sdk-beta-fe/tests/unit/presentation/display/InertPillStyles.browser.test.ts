import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { InertPill, InertPillVariant } from '@src/presentation/display';
import { normalizeColor, normalizeColors } from '../../../support/CssColors';
import '@src/index.css';

// The `tint` and `frost` pills only pick the `surface-tint` and `surface-frost` styles, so they compute what a plain
// element with the class computes, and the style knobs on a wrapper tune them. Forced colours replace fills and
// borders with system colours by design, so there is nothing to compare.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a pill, optionally inside a wrapper that carries `knobs` as an inline style, and returns the pill. */
function mountPill(props: Record<string, unknown>, knobs = ''): HTMLElement {
  wrapper = mount(
    {
      render: () => h('div', { style: knobs, 'data-host': '' }, [h(InertPill, props, { default: () => 'x' })]),
    },
    { attachTo: document.body },
  );
  return wrapper.get('[data-host] > *').element as HTMLElement;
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

describe('the pill variants', () => {
  it('names the styles by their utility', () => {
    expect(InertPillVariant.Tint).toBe('tint');
    expect(InertPillVariant.Frost).toBe('frost');
    expect(Object.values(InertPillVariant)).not.toContain('glass');
  });
});

describe.skipIf(isForcedColors)('the tint pill', () => {
  it('lays the frost wash and border over a 40% shade with no blur', () => {
    expect(look(mountPill({ variant: 'tint' }))).toEqual({
      fill: 'rgba(0, 0, 0, 0.4)',
      image: 'linear-gradient(rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.2))',
      edge: 'rgba(255, 255, 255, 0.4)',
      width: '1px',
      line: 'solid',
      text: 'rgb(255, 255, 255)',
      blur: 'none',
    });
  });

  it('computes what a plain surface-tint element computes', () => {
    const plain = document.createElement('div');
    plain.className = 'surface-tint';
    document.body.append(plain);
    const reference = getComputedStyle(plain);
    const style = getComputedStyle(mountPill({ variant: 'tint' }));
    for (const property of ['background-color', 'background-image', 'border-top-color', 'border-top-style', 'color']) {
      expect(style.getPropertyValue(property)).toBe(reference.getPropertyValue(property));
    }
  });

  it('reads the --tint-* knobs of a wrapper', () => {
    const painted = look(
      mountPill(
        { variant: 'tint' },
        '--tint-shade: rgb(0 0 0 / 60%); --tint-edge: rgb(255 0 0 / 50%); --tint-text: red',
      ),
    );
    expect(painted.fill).toBe('rgba(0, 0, 0, 0.6)');
    expect(painted.edge).toBe('rgba(255, 0, 0, 0.5)');
    expect(painted.text).toBe('rgb(255, 0, 0)');
  });

  it('draws a dashed border under borderStyle, or a caller border-dashed', () => {
    expect(getComputedStyle(mountPill({ variant: 'tint', borderStyle: 'dashed' })).borderTopStyle).toBe('dashed');
    expect(getComputedStyle(mountPill({ variant: 'tint', class: 'border-dashed' })).borderTopStyle).toBe('dashed');
  });

  it('draws the same border outlined or not', () => {
    const plain = getComputedStyle(mountPill({ variant: 'tint' }));
    const [color, width, style] = [plain.borderTopColor, plain.borderTopWidth, plain.borderTopStyle];
    const outlined = getComputedStyle(mountPill({ variant: 'tint', isOutlined: true }));
    expect([outlined.borderTopColor, outlined.borderTopWidth, outlined.borderTopStyle]).toEqual([color, width, style]);
  });

  it('keeps the style when a caller adds classes', () => {
    const pill = mountPill({ variant: 'tint', class: 'px-4 border-dashed' });
    expect(pill.classList.contains('surface-tint')).toBe(true);
    expect(look(pill).fill).toBe('rgba(0, 0, 0, 0.4)');
  });
});

describe.skipIf(isForcedColors)('the frost pill', () => {
  it('draws a 20% light fill and a 40% light border, no shade and no blur', () => {
    expect(look(mountPill({ variant: 'frost' }))).toEqual({
      fill: 'rgba(255, 255, 255, 0.2)',
      image: 'none',
      edge: 'rgba(255, 255, 255, 0.4)',
      width: '1px',
      line: 'solid',
      text: 'rgb(255, 255, 255)',
      blur: 'none',
    });
  });

  it('reads the --frost-* knobs of a wrapper', () => {
    const painted = look(
      mountPill(
        { variant: 'frost' },
        '--frost-fill: rgb(255 255 255 / 30%); --frost-edge: rgb(255 0 0 / 50%); --frost-text: red',
      ),
    );
    expect(painted.fill).toBe('rgba(255, 255, 255, 0.3)');
    expect(painted.edge).toBe('rgba(255, 0, 0, 0.5)');
    expect(painted.text).toBe('rgb(255, 0, 0)');
  });

  it('follows --frost-color of a wrapper through its default fill and edge', () => {
    const painted = look(mountPill({ variant: 'frost' }, '--frost-color: rgb(255 0 0)'));
    expect(painted.fill).toBe('rgba(255, 0, 0, 0.2)');
    expect(painted.edge).toBe('rgba(255, 0, 0, 0.4)');
  });

  it('draws a dashed border under borderStyle', () => {
    expect(getComputedStyle(mountPill({ variant: 'frost', borderStyle: 'dashed' })).borderTopStyle).toBe('dashed');
  });
});
