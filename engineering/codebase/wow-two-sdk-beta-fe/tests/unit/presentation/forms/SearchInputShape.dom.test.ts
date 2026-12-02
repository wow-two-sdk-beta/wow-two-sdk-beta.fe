import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { SearchInput, SearchInputShape } from '@src/presentation/forms';

describe('SearchInput shape', () => {
  it('rounds the field fully for the pill shape and leaves the control radius by default', () => {
    const pill = mount(SearchInput, { props: { shape: SearchInputShape.Pill } });
    const plain = mount(SearchInput);
    expect(pill.get('input').classes()).toContain('rounded-full');
    expect(plain.get('input').classes()).not.toContain('rounded-full');
  });

  it('keeps the shape on the input, not the wrapper, and the consumer class on the wrapper', () => {
    const wrapper = mount(SearchInput, { props: { shape: SearchInputShape.Pill }, attrs: { class: 'w-64' } });
    expect(wrapper.classes()).toContain('w-64');
    expect(wrapper.classes()).not.toContain('rounded-full');
  });

  it('rounds the clear button fully for the pill shape and keeps the control corner by default', () => {
    const pill = mount(SearchInput, { props: { shape: SearchInputShape.Pill, defaultValue: 'abc' } });
    const plain = mount(SearchInput, { props: { defaultValue: 'abc' } });
    expect(pill.get('button').classes()).toContain('rounded-full');
    expect(pill.get('button').classes()).not.toContain('rounded');
    expect(plain.get('button').classes()).toContain('rounded');
    expect(plain.get('button').classes()).not.toContain('rounded-full');
  });

  it('keeps the round clear button and its coarse hit area together, on every size', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const button = mount(SearchInput, { props: { shape: SearchInputShape.Pill, size, defaultValue: 'abc' } }).get(
        'button',
      );
      expect(button.classes(), size).toContain('rounded-full');
      expect(
        button.classes().some((name) => name.includes('pointer-coarse')),
        size,
      ).toBe(true);
    }
  });

  it('draws no clear button without a value, whatever the shape', () => {
    const pill = mount(SearchInput, { props: { shape: SearchInputShape.Pill } });
    expect(pill.find('button').exists()).toBe(false);
  });
});
