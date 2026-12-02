import { describe, expect, it } from 'vitest';
import { FocusRing } from '@src/foundation/styles';

describe('FocusRing', () => {
  it('draws a 2px ring in the ring colour on :focus-visible only, at four gaps', () => {
    for (const ring of Object.values(FocusRing)) {
      expect(ring.split(' ')).toEqual(
        expect.arrayContaining(['focus-visible:outline-2', 'focus-visible:outline-ring']),
      );
    }
    expect(FocusRing.Default).toContain('focus-visible:outline-offset-2');
    expect(FocusRing.Snug).toContain('focus-visible:outline-offset-1');
    expect(FocusRing.Roomy).toContain('focus-visible:outline-offset-4');
    expect(FocusRing.Flush).not.toContain('outline-offset');
  });
});
