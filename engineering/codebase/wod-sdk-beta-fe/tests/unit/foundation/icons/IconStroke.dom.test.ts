import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { Check, ChevronDown } from 'lucide-vue-next';
import { Icon } from '@src/foundation/icons';

// Icons draw one stroke. lucide writes `stroke-width` in viewBox units, so a 12px icon scaled from 24 units draws half
// the attribute: `Icon` asks for the absolute width, which makes the attribute `width * 24 / size`, and the pixel
// width it renders is `attribute * size / 24`. The stylesheet's `--icon-stroke` takes that width over; its test is
// IconStroke.test.ts.

const drawn = 1.5;

/** The pixel width an svg of `size` renders for the given `stroke-width` attribute on a 24-unit viewBox. */
function renderedWidth(svg: SVGElement, size: number): number {
  return (Number(svg.getAttribute('stroke-width')) * size) / 24;
}

describe('Icon stroke', () => {
  it.each([12, 16, 20, 24])('renders a %ipx line at %ipx', (size) => {
    const wrapper = mount(Icon, { props: { icon: Check, size } });
    try {
      const svg = wrapper.get('svg').element;
      expect(svg.getAttribute('width')).toBe(String(size));
      expect(renderedWidth(svg, size)).toBe(drawn);
    } finally {
      wrapper.unmount();
    }
  });

  it('renders the same line at 12, 16 and 24px, whatever the glyph', () => {
    const widths = [12, 16, 24].flatMap((size) =>
      [Check, ChevronDown].map((icon) => {
        const wrapper = mount(Icon, { props: { icon, size } });
        try {
          return renderedWidth(wrapper.get('svg').element, size);
        } finally {
          wrapper.unmount();
        }
      }),
    );
    expect(new Set(widths)).toEqual(new Set([drawn]));
  });

  it('keeps the default size on the same line', () => {
    const wrapper = mount(Icon, { props: { icon: Check } });
    try {
      expect(renderedWidth(wrapper.get('svg').element, 20)).toBe(drawn);
    } finally {
      wrapper.unmount();
    }
  });

  it('hands the svg to the stylesheet rule that draws --icon-stroke', () => {
    const wrapper = mount(Icon, { props: { icon: Check } });
    try {
      expect(wrapper.get('svg').attributes('data-icon')).toBeDefined();
    } finally {
      wrapper.unmount();
    }
  });

  it('ignores a stroke width a caller passes', () => {
    const wrapper = mount(Icon, { props: { icon: Check, size: 16 }, attrs: { 'stroke-width': 4 } });
    try {
      expect(renderedWidth(wrapper.get('svg').element, 16)).toBe(drawn);
    } finally {
      wrapper.unmount();
    }
  });
});
