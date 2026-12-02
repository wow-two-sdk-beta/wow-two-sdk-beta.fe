import { describe, expect, it } from 'vitest';
import { StringExtensions } from '@src/foundation/formatters';

describe('StringExtensions.toLowerCase', () => {
  it('trims and lowercases a label', () => {
    expect(StringExtensions.toLowerCase('  Contemporary Art ')).toBe('contemporary art');
    expect(StringExtensions.toLowerCase('EVENT')).toBe('event');
  });

  it('keeps an already lowercase label as it is', () => {
    expect(StringExtensions.toLowerCase('exhibition')).toBe('exhibition');
  });

  it('keeps inner whitespace and lowercases letters beyond ASCII', () => {
    expect(StringExtensions.toLowerCase('Música  En Vivo')).toBe('música  en vivo');
  });

  it.each([null, undefined, '', '   ', '\n\t'])('returns undefined for %j', (value) => {
    expect(StringExtensions.toLowerCase(value)).toBeUndefined();
  });
});
