import { describe, expect, it } from 'vitest';
import { StringExtensions } from '@src/foundation/formatters';

describe('StringExtensions.toLowerLabel', () => {
  it('trims and lowercases a label', () => {
    expect(StringExtensions.toLowerLabel('  Contemporary Art ')).toBe('contemporary art');
    expect(StringExtensions.toLowerLabel('EVENT')).toBe('event');
  });

  it('keeps an already lowercase label as it is', () => {
    expect(StringExtensions.toLowerLabel('exhibition')).toBe('exhibition');
  });

  it('keeps inner whitespace and lowercases letters beyond ASCII', () => {
    expect(StringExtensions.toLowerLabel('Música  En Vivo')).toBe('música  en vivo');
  });

  it.each([null, undefined, '', '   ', '\n\t'])('returns undefined for %j', (value) => {
    expect(StringExtensions.toLowerLabel(value)).toBeUndefined();
  });
});
