import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { SurfaceBlur, SurfaceStyle } from '@src/foundation/styles';
import { InertPill, InertPillShape, InertPillVariant } from '@src/presentation/display';

const members = Object.entries(SurfaceBlur);

describe('InertPill blur', () => {
  it.each(members)('SurfaceBlur.%s adds the %s utility', (_member, utility) => {
    const wrapper = mount(InertPill, { props: { blur: utility }, slots: { default: 'x' } });
    expect(wrapper.classes()).toContain(utility);
  });

  it('adds exactly one blur utility for a member', () => {
    const wrapper = mount(InertPill, { props: { blur: SurfaceBlur.Md }, slots: { default: 'x' } });
    const blurs = wrapper.classes().filter((name) => name.startsWith('surface-blur'));
    expect(blurs).toEqual([SurfaceBlur.Md]);
  });

  it('draws no blur by default, for every variant', () => {
    for (const variant of Object.values(InertPillVariant)) {
      const wrapper = mount(InertPill, { props: { variant }, slots: { default: 'x' } });
      expect(
        wrapper.classes().filter((name) => name.startsWith('surface-blur')),
        variant,
      ).toEqual([]);
    }
  });

  it('keeps the style of the variant beside the blur', () => {
    const wrapper = mount(InertPill, {
      props: { variant: InertPillVariant.Tint, shape: InertPillShape.Circle, blur: SurfaceBlur.Md },
      slots: { default: () => h('svg') },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([SurfaceStyle.Tint, SurfaceBlur.Md, 'aspect-square', 'rounded-full']),
    );
    expect(wrapper.attributes('data-variant')).toBe('tint');
  });

  it('keeps a caller class beside the blur', () => {
    const wrapper = mount(InertPill, {
      props: { blur: SurfaceBlur.Sm },
      attrs: { class: 'w-24' },
      slots: { default: 'x' },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['w-24', SurfaceBlur.Sm]));
  });
});
