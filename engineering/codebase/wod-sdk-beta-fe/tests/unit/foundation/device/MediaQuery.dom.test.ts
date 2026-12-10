import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from '@src/foundation/device';

const Query = '(min-width: 768px)';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Stubs `matchMedia` so every query answers `matches`. */
function answer(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener: () => {}, removeEventListener: () => {} })),
  );
}

describe('useMediaQuery', () => {
  it.each([true, false])('holds the matchMedia answer in setup, before mount: %s', (matches) => {
    answer(matches);
    const seen: boolean[] = [];
    mount(
      defineComponent({
        setup() {
          const query = useMediaQuery(Query);
          seen.push(query.value);
          return () => h('span', String(query.value));
        },
      }),
    ).unmount();
    expect(seen).toEqual([window.matchMedia(Query).matches]);
    expect(seen).toEqual([matches]);
  });

  it('holds false without a window', async () => {
    answer(true);
    vi.stubGlobal('window', undefined);
    const html = await renderToString(
      h(
        defineComponent({
          setup() {
            const query = useMediaQuery(Query);
            return () => h('span', String(query.value));
          },
        }),
      ),
    );
    expect(html).toBe('<span>false</span>');
  });
});
