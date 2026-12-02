import { describe, expect, it } from 'vitest';
import { LoadMorePhase, LoadMoreState, LoadMoreStateExtensions } from '@src/foundation/virtualization';

describe('LoadMoreStateExtensions.isSettled', () => {
  it.each([
    [LoadMoreState.FirstLoad, false],
    [LoadMoreState.Unavailable, false],
    [LoadMoreState.Gated, true],
    [LoadMoreState.Automatic, true],
    [LoadMoreState.End, true],
  ] as const)('reads %s as settled = %s', (state, expected) => {
    expect(LoadMoreStateExtensions.isSettled(state)).toBe(expected);
  });
});

describe('LoadMorePhase', () => {
  it('names the three reads a failure belongs to', () => {
    expect(LoadMorePhase).toEqual({ First: 'first', Next: 'next', Head: 'head' });
  });
});
