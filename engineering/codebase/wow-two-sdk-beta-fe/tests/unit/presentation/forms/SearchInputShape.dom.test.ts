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
});
