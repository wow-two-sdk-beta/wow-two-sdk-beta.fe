import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { PollerState, usePolling, type PollingHandle } from '@src/foundation/net';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('usePolling', () => {
  it('keeps a manual pause and a manual stop across an interval change', async () => {
    const fn = vi.fn();
    const intervalMs = ref(100);
    let handle!: PollingHandle;
    const wrapper = mount(
      defineComponent({
        setup() {
          handle = usePolling(fn, () => ({ intervalMs: intervalMs.value }));
          return () => h('span');
        },
      }),
    );
    await vi.advanceTimersByTimeAsync(150);
    expect(fn).toHaveBeenCalledTimes(1);
    handle.pause();
    intervalMs.value = 50;
    await vi.advanceTimersByTimeAsync(500);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(handle.state.value).toBe(PollerState.Paused);
    handle.resume();
    await vi.advanceTimersByTimeAsync(0);
    handle.stop();
    intervalMs.value = 25;
    await vi.advanceTimersByTimeAsync(500);
    expect(handle.state.value).toBe(PollerState.Stopped);
    wrapper.unmount();
  });
});
