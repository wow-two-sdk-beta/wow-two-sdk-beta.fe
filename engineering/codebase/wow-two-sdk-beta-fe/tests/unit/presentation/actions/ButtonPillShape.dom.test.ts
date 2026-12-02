import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { Button, ButtonShape } from '@src/presentation/actions';

describe('Button pill shape', () => {
  it('rounds the ends fully and keeps the text width', () => {
    const wrapper = mount(Button, { props: { shape: ButtonShape.Pill }, slots: { default: 'Remove' } });
    const classes = wrapper.get('button').classes();
    expect(classes).toContain('rounded-full!');
    expect(classes).not.toContain('aspect-square');
    expect(classes).not.toContain('px-0!');
  });
});
