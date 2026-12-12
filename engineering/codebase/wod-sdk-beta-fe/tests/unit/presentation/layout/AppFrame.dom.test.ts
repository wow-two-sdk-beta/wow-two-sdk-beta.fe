import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { computed, h, nextTick, ref, type Ref, type VNode } from 'vue';
import { DeviceClass, DeviceClassKey, type DeviceClassState } from '@src/foundation/device';
import { AppFrame, type AppFrameNavSlotProps } from '@src/presentation/layout';
import { AccountMenu, type AppSwitcherItem } from '@src/presentation/nav';

const DefaultKey = 'wod.app-frame.sidebar-collapsed';

const Apps: readonly AppSwitcherItem[] = [
  { key: 'desk', label: 'Desk', href: 'https://desk.example.com/', kind: 'app' },
  { key: 'blog', label: 'Blog', href: 'https://blog.example.com/', kind: 'site' },
];

const wrappers: VueWrapper[] = [];

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat the drawer's links as hidden.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  localStorage.clear();
  vi.restoreAllMocks();
});

/** Answers the `md` and `lg` min-width queries, so the frame takes its phone, tablet or desktop surface. */
function viewport({ md, lg }: { md: boolean; lg: boolean }): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: query.includes('768px') ? md : query.includes('1024px') ? lg : false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

const Desktop = { md: true, lg: true };
const Tablet = { md: true, lg: false };
const Phone = { md: false, lg: false };

/**
 * Settles the Portal teleport and mount focus, then lets the clock advance: Vue's event invoker skips
 * an event stamped in the millisecond its listener was attached.
 */
async function settle(): Promise<void> {
  for (let tick = 0; tick < 4; tick += 1) await nextTick();
  const mountedAt = Date.now();
  while (Date.now() === mountedAt) await Promise.resolve();
}

interface Mounted {
  readonly wrapper: VueWrapper;
  readonly nav: AppFrameNavSlotProps[];
  readonly brand: boolean[];
}

/** What an app root's `provideDeviceTargets` would provide, with the effective class held in the given ref. */
function deviceState(effective: Ref<DeviceClass>): DeviceClassState {
  return {
    detected: computed(() => effective.value),
    effective: computed(() => effective.value),
    isShortHeight: computed(() => false),
    isCoarsePointer: computed(() => false),
  };
}

async function frame(
  props: Record<string, unknown> = {},
  slots: Record<string, (() => VNode | VNode[] | string) | undefined> = {},
  options: { nav?: boolean; deviceClass?: Ref<DeviceClass> } = {},
): Promise<Mounted> {
  const nav: AppFrameNavSlotProps[] = [];
  const brand: boolean[] = [];
  const wrapper = mount(AppFrame, {
    props,
    global: options.deviceClass ? { provide: { [DeviceClassKey as symbol]: deviceState(options.deviceClass) } } : {},
    slots: {
      brand: (slot: { isRail: boolean }) => {
        brand.push(slot.isRail);
        return h('a', { href: '/', 'data-brand-link': '' }, slot.isRail ? 'W' : 'Console');
      },
      ...(options.nav === false
        ? {}
        : {
            nav: (slot: AppFrameNavSlotProps) => {
              nav.push({ ...slot });
              return h('a', { href: '#/one', 'data-nav-link': '' }, 'One');
            },
          }),
      default: () => 'Page',
      ...slots,
    },
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  await settle();
  return { wrapper, nav, brand };
}

const root = (): HTMLElement => document.querySelector<HTMLElement>('[data-app-frame]')!;
const brandCell = (): HTMLElement => document.querySelector<HTMLElement>('[data-app-frame-brand]')!;
const toggle = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('[data-app-frame-toggle]')!;
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog]');

describe('AppFrame desktop', () => {
  it('renders the brand cell, toggle, trail and account trigger', async () => {
    viewport(Desktop);
    await frame({ crumbs: [{ label: 'Operations', href: '/ops' }, { label: 'Release' }], account: { name: 'Dana' } });
    expect(root().style.getPropertyValue('--frame-sidebar-size')).toBe('var(--frame-sidebar-width)');
    expect(toggle()).not.toBeNull();
    expect(document.querySelector('nav[aria-label=Breadcrumb]')).not.toBeNull();
    expect(document.querySelector('button[aria-haspopup=menu]')).not.toBeNull();
    expect(root().hasAttribute('data-rail')).toBe(false);
    expect(document.querySelector('aside')).not.toBeNull();
  });

  it('collapses to the rail and remembers the choice', async () => {
    viewport(Desktop);
    const { wrapper, nav } = await frame();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    toggle().click();
    await settle();
    expect(root().hasAttribute('data-rail')).toBe(true);
    expect(root().style.getPropertyValue('--frame-sidebar-size')).toBe('var(--frame-rail-width)');
    expect(nav.at(-1)?.isRail).toBe(true);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(wrapper.emitted('collapse')).toEqual([[true]]);
    expect(localStorage.getItem(DefaultKey)).toBe('true');

    await frame();
    expect(document.querySelectorAll('[data-app-frame]')[1]!.hasAttribute('data-rail')).toBe(true);
  });

  it('honours a custom storage key', async () => {
    viewport(Desktop);
    await frame({ collapseStorageKey: 'my.key' });
    toggle().click();
    await settle();
    expect(localStorage.getItem('my.key')).toBe('true');
    expect(localStorage.getItem(DefaultKey)).toBeNull();
  });

  it('starts as the rail with is-collapsed-by-default and stores nothing', async () => {
    viewport(Desktop);
    await frame({ isCollapsedByDefault: true });
    expect(root().hasAttribute('data-rail')).toBe(true);
    expect(root().style.getPropertyValue('--frame-sidebar-size')).toBe('var(--frame-rail-width)');
    expect(localStorage.length).toBe(0);
  });

  it('shows the content container at the shared width, and none at full width', async () => {
    viewport(Desktop);
    await frame();
    const container = document.querySelector<HTMLElement>('[data-content-container]');
    expect(container?.style.maxWidth).toBe('var(--frame-content-max)');
    document.body.innerHTML = '';
    await frame({ contentWidth: 'full' });
    expect(document.querySelector('[data-content-container]')).toBeNull();
  });

  it('lists the bar slots in DOM order', async () => {
    viewport(Desktop);
    await frame(
      { account: { name: 'Dana' } },
      {
        'bar-start': () => h('i', { 'data-slot': 'bar-start' }),
        trail: () => h('i', { 'data-slot': 'trail' }),
        'bar-end': () => h('i', { 'data-slot': 'bar-end' }),
        notice: () => h('i', { 'data-slot': 'notice' }),
      },
    );
    const order = [...document.querySelectorAll('[data-app-frame-row] > *')].map((node) =>
      node.hasAttribute('data-app-frame-toggle')
        ? 'toggle'
        : node.getAttribute('data-slot') || (node.matches('button[aria-haspopup=menu]') ? 'account' : ''),
    );
    expect(order.filter(Boolean)).toEqual(['toggle', 'bar-start', 'trail', 'bar-end', 'account']);
    expect(document.querySelector('[data-slot=notice]')).not.toBeNull();
  });
});

describe('AppFrame first frame', () => {
  const SidebarTransition = 'transition-[--frame-sidebar-size]';
  const BrandTransition = 'transition-[grid-template-columns,opacity]';
  const versionCell = (): HTMLElement => brandCell().querySelector<HTMLElement>(':scope > div.grid')!;

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a stored collapsed desktop sidebar as the rail, arming its transitions after the first paint', async () => {
    viewport(Desktop);
    localStorage.setItem(DefaultKey, 'true');
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    const rail: boolean[] = [];
    wrappers.push(
      mount(AppFrame, {
        props: { version: '0.4.2' },
        slots: {
          nav: (slot: AppFrameNavSlotProps) => {
            rail.push(slot.isRail);
            return h('a', { href: '#/one' }, 'One');
          },
        },
        attachTo: document.body,
      }),
    );

    // Mount reads the viewport in a microtask, before any paint: this is the first frame the user sees.
    await nextTick();
    expect(rail.length).toBeGreaterThan(0);
    expect(rail.every(Boolean)).toBe(true);
    expect(root().hasAttribute('data-rail')).toBe(true);
    expect(root().style.getPropertyValue('--frame-sidebar-size')).toBe('var(--frame-rail-width)');
    expect(root().className).not.toContain(SidebarTransition);
    expect(versionCell().className).not.toContain(BrandTransition);

    // The first frame callback runs before the first paint.
    vi.advanceTimersToNextFrame();
    await nextTick();
    expect(root().hasAttribute('data-ready')).toBe(false);
    expect(root().className).not.toContain(SidebarTransition);

    vi.advanceTimersToNextFrame();
    await nextTick();
    expect(root().hasAttribute('data-ready')).toBe(true);
    expect(root().className).toContain(SidebarTransition);
    expect(versionCell().className).toContain(BrandTransition);
    expect(rail.every(Boolean)).toBe(true);
  });
});

describe('AppFrame tablet', () => {
  it('forces the rail and opens the full navigation in a drawer', async () => {
    viewport(Tablet);
    const { nav } = await frame();
    expect(root().hasAttribute('data-rail')).toBe(true);
    expect(toggle().getAttribute('aria-label')).toBe('Open navigation');
    expect(dialog()).toBeNull();
    toggle().click();
    await settle();
    expect(dialog()).not.toBeNull();
    expect(dialog()!.querySelector('[data-nav-link]')).not.toBeNull();
    expect(nav.at(-1)?.isRail).toBe(false);
  });

  it('closes the drawer when a link inside it is clicked', async () => {
    viewport(Tablet);
    await frame();
    toggle().click();
    await settle();
    dialog()!.querySelector<HTMLAnchorElement>('[data-nav-link]')!.click();
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });
});

describe('AppFrame phone', () => {
  it('carries the brand inline as the mark and keeps the toggle without a bottom bar', async () => {
    viewport(Phone);
    const { brand } = await frame({ version: '0.4.2' });
    expect(brandCell().closest('[data-app-frame-row]')).not.toBeNull();
    expect(brand.at(-1)).toBe(true);
    expect(toggle()).not.toBeNull();
    expect(document.querySelector('[data-app-frame-phone-nav]')).toBeNull();
  });

  it('drops the toggle and renders the bottom bar with a phone-nav slot', async () => {
    viewport(Phone);
    await frame({}, { 'phone-nav': () => h('nav', { 'data-bottom': '' }) });
    expect(toggle()).toBeNull();
    expect(document.querySelector('[data-app-frame-phone-nav] [data-bottom]')).not.toBeNull();
  });
});

describe('AppFrame isPhone', () => {
  const bottomNav = { 'phone-nav': () => h('nav', { 'data-bottom': '' }) };

  it('serves the phone layout at a desktop width when true', async () => {
    viewport(Desktop);
    const { brand } = await frame({ isPhone: true, version: '0.4.2' }, bottomNav);
    expect(document.querySelector('[data-app-frame-phone-nav] [data-bottom]')).not.toBeNull();
    expect(toggle()).toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).not.toBeNull();
    expect(brand.at(-1)).toBe(true);
    expect(document.querySelector('[data-version-badge]')).toBeNull();
    expect(document.querySelector('aside')).toBeNull();
    expect(root().hasAttribute('data-rail')).toBe(false);
  });

  it('leaves the desktop layout alone when omitted', async () => {
    viewport(Desktop);
    const { brand } = await frame({ version: '0.4.2' }, bottomNav);
    expect(document.querySelector('[data-app-frame-phone-nav]')).toBeNull();
    expect(toggle()).not.toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).toBeNull();
    expect(brand.at(-1)).toBe(false);
    expect(document.querySelector('[data-version-badge]')).not.toBeNull();
    expect(document.querySelector('aside')).not.toBeNull();
  });

  it('is never also a desktop: the toggle opens the drawer and does not collapse the sidebar', async () => {
    viewport(Desktop);
    const { wrapper } = await frame({ isPhone: true });
    expect(toggle().getAttribute('aria-label')).toBe('Open navigation');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    toggle().click();
    await settle();
    expect(dialog()!.querySelector('[data-nav-link]')).not.toBeNull();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(wrapper.emitted('collapse')).toBeUndefined();
    expect(localStorage.length).toBe(0);
  });

  it('lifts a phone-width viewport off the phone layout when false', async () => {
    viewport(Phone);
    const { brand } = await frame({ isPhone: false }, bottomNav);
    expect(document.querySelector('[data-app-frame-phone-nav]')).toBeNull();
    expect(toggle().getAttribute('aria-label')).toBe('Open navigation');
    expect(brandCell().closest('[data-app-frame-row]')).toBeNull();
    expect(brand.at(-1)).toBe(true);
    expect(root().hasAttribute('data-rail')).toBe(true);
    expect(document.querySelector('aside')).not.toBeNull();
  });

  it('renders the sidebar from md up when nothing is passed and no class is provided', async () => {
    viewport(Tablet);
    await frame({}, bottomNav);
    expect(document.querySelector('aside')).not.toBeNull();
    expect(document.querySelector('[data-app-frame-phone-nav]')).toBeNull();
  });

  it('collapses the sidebar below md when nothing is passed and no class is provided', async () => {
    viewport(Phone);
    await frame({}, bottomNav);
    expect(document.querySelector('aside')).toBeNull();
    expect(document.querySelector('[data-app-frame-phone-nav]')).not.toBeNull();
  });
});

describe('AppFrame provided device class', () => {
  const bottomNav = { 'phone-nav': () => h('nav', { 'data-bottom': '' }) };
  const isPhoneLayout = (): boolean => document.querySelector('[data-app-frame-phone-nav]') !== null;

  it('serves the phone layout at a desktop width when the effective class is phone', async () => {
    viewport(Desktop);
    const { brand } = await frame({}, bottomNav, { deviceClass: ref(DeviceClass.Phone) });
    expect(isPhoneLayout()).toBe(true);
    expect(toggle()).toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).not.toBeNull();
    expect(brand.at(-1)).toBe(true);
    expect(document.querySelector('aside')).toBeNull();
  });

  it('leaves the desktop layout alone when the effective class is desktop', async () => {
    viewport(Desktop);
    await frame({}, bottomNav, { deviceClass: ref(DeviceClass.Desktop) });
    expect(isPhoneLayout()).toBe(false);
    expect(toggle()).not.toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).toBeNull();
    expect(document.querySelector('aside')).not.toBeNull();
  });

  it('leaves the viewport in charge when the effective class is tablet', async () => {
    viewport(Desktop);
    await frame({}, bottomNav, { deviceClass: ref(DeviceClass.Tablet) });
    expect(isPhoneLayout()).toBe(false);
    expect(root().hasAttribute('data-rail')).toBe(false);
  });

  it('keeps a phone-width viewport on the phone layout whatever class is provided', async () => {
    viewport(Phone);
    await frame({}, bottomNav, { deviceClass: ref(DeviceClass.Desktop) });
    expect(isPhoneLayout()).toBe(true);
  });

  it('lets isPhone override the provided class in both directions', async () => {
    viewport(Desktop);
    await frame({ isPhone: false }, bottomNav, { deviceClass: ref(DeviceClass.Phone) });
    expect(isPhoneLayout()).toBe(false);
    expect(document.querySelector('aside')).not.toBeNull();
    document.body.innerHTML = '';
    await frame({ isPhone: true }, bottomNav, { deviceClass: ref(DeviceClass.Desktop) });
    expect(isPhoneLayout()).toBe(true);
  });

  it('follows the class as it changes', async () => {
    viewport(Desktop);
    const effective = ref<DeviceClass>(DeviceClass.Desktop);
    await frame({}, bottomNav, { deviceClass: effective });
    expect(isPhoneLayout()).toBe(false);
    effective.value = DeviceClass.Phone;
    await settle();
    expect(isPhoneLayout()).toBe(true);
    expect(document.querySelector('aside')).toBeNull();
    effective.value = DeviceClass.Desktop;
    await settle();
    expect(isPhoneLayout()).toBe(false);
    expect(document.querySelector('aside')).not.toBeNull();
  });
});

describe('AppFrame without navigation', () => {
  it('has no sidebar, toggle or brand cell above it without a nav slot', async () => {
    viewport(Desktop);
    const { brand } = await frame({}, {}, { nav: false });
    expect(document.querySelector('aside')).toBeNull();
    expect(toggle()).toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).not.toBeNull();
    expect(brand.at(-1)).toBe(false);
  });

  it('treats has-navigation false like a missing slot', async () => {
    viewport(Desktop);
    await frame({ hasNavigation: false });
    expect(document.querySelector('aside')).toBeNull();
    expect(toggle()).toBeNull();
    expect(brandCell().closest('[data-app-frame-row]')).not.toBeNull();
  });
});

describe('AppFrame brand, trail and account', () => {
  it('renders the app switcher, compact in the rail', async () => {
    viewport(Desktop);
    await frame({ apps: Apps, currentApp: 'desk', isCollapsedByDefault: true });
    const trigger = document.querySelector<HTMLElement>('button[aria-haspopup=dialog]');
    expect(trigger).not.toBeNull();
    expect(trigger!.hasAttribute('data-compact')).toBe(true);
  });

  it('keeps the switcher full in the open sidebar', async () => {
    viewport(Desktop);
    await frame({ apps: Apps, currentApp: 'desk' });
    expect(document.querySelector('button[aria-haspopup=dialog]')!.hasAttribute('data-compact')).toBe(false);
  });

  it('hands a plain click on a same-origin crumb to onNavigate', async () => {
    viewport(Desktop);
    const onNavigate = vi.fn();
    await frame({ crumbs: [{ label: 'Deployments', href: '/deployments' }, { label: 'Release' }], onNavigate });
    const link = document.querySelector<HTMLAnchorElement>('nav[aria-label=Breadcrumb] a')!;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    expect(onNavigate).toHaveBeenCalledWith('/deployments', expect.any(MouseEvent));
    expect(event.defaultPrevented).toBe(true);
  });

  it('leaves a ctrl-click and an absolute href to the browser', async () => {
    viewport(Desktop);
    const onNavigate = vi.fn();
    await frame({
      crumbs: [
        { label: 'Local', href: '/local' },
        { label: 'Remote', href: 'https://example.com/remote' },
        { label: 'Release' },
      ],
      onNavigate,
    });
    const [local, remote] = document.querySelectorAll<HTMLAnchorElement>('nav[aria-label=Breadcrumb] a');
    const ctrl = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true });
    local!.dispatchEvent(ctrl);
    const absolute = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    remote!.dispatchEvent(absolute);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(ctrl.defaultPrevented).toBe(false);
    expect(absolute.defaultPrevented).toBe(false);
  });

  it('re-emits the account menu language change', async () => {
    viewport(Desktop);
    const { wrapper } = await frame({ account: { name: 'Dana', showAppearance: false } });
    wrapper.findComponent(AccountMenu).vm.$emit('update:locale', 'ru');
    expect(wrapper.emitted('update:locale')).toEqual([['ru']]);
  });

  it('replaces the account menu with the account slot', async () => {
    viewport(Desktop);
    await frame({ account: { name: 'Dana' } }, { account: () => h('i', { 'data-own-account': '' }) });
    expect(document.querySelector('[data-own-account]')).not.toBeNull();
    expect(document.querySelector('button[aria-haspopup=menu]')).toBeNull();
  });
});

describe('AppFrame version', () => {
  it('offers a reload while the running version differs', async () => {
    viewport(Desktop);
    const onReload = vi.fn();
    await frame({ version: '0.4.2', runningVersion: '0.4.3', onReload });
    const badge = document.querySelector<HTMLButtonElement>('[data-version-badge]')!;
    expect(badge.tagName).toBe('BUTTON');
    expect(badge.hasAttribute('data-stale')).toBe(true);
    badge.click();
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('shows a plain badge while the versions match', async () => {
    viewport(Desktop);
    await frame({ version: '0.4.2', runningVersion: '0.4.2' });
    expect(document.querySelector('[data-version-badge]')!.tagName).toBe('SPAN');
  });
});

describe('AppFrame per-app options', () => {
  it('caps the page column at the app’s own width', async () => {
    viewport(Desktop);
    await frame({ contentMaxWidth: 1800 });
    expect(document.querySelector<HTMLElement>('[data-content-container]')!.style.maxWidth).toBe('1800px');
  });

  it('passes a class to the bar, the sidebar, the main region and the page column', async () => {
    viewport(Desktop);
    await frame({ barClass: 'no-print', sidebarClass: 'app-side', mainClass: 'app-main', contentClass: 'app-page' });
    expect(document.querySelector('[data-app-frame-bar]')!.classList.contains('no-print')).toBe(true);
    expect(document.querySelector('aside')!.classList.contains('app-side')).toBe(true);
    expect(document.querySelector('main')!.classList.contains('app-main')).toBe(true);
    expect(document.querySelector('[data-content-container]')!.parentElement!.classList.contains('app-page')).toBe(
      true,
    );
  });

  it('renders the sidebar footer under the navigation, with the rail state', async () => {
    viewport(Desktop);
    const rails: boolean[] = [];
    await frame(
      {},
      {
        'nav-footer': ((slot: { isRail: boolean }) => {
          rails.push(slot.isRail);
          return h('a', { href: '#/home', 'data-foot-link': '' }, 'Home');
        }) as never,
      },
    );
    const footer = document.querySelector('[data-app-frame-nav-footer]')!;
    expect(footer.querySelector('[data-foot-link]')).not.toBeNull();
    const nav = document.querySelector('[data-nav-link]')!;
    expect(nav.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(rails.at(-1)).toBe(false);

    toggle().click();
    await settle();
    expect(rails.at(-1)).toBe(true);
  });

  it('takes plain strings as a trail without links, under the app’s own landmark name', async () => {
    viewport(Desktop);
    await frame({ crumbs: ['Catalogues', 'Winter'], trailLabel: 'You are here' });
    const trail = document.querySelector('nav[aria-label="You are here"]')!;
    expect(trail.textContent).toContain('Catalogues');
    expect(trail.querySelector('a')).toBeNull();
    expect(trail.querySelector('[aria-current=page]')!.textContent).toContain('Winter');
  });

  it('names the version badge and the skip link in the app’s words', async () => {
    viewport(Desktop);
    await frame({
      version: '0.4.2',
      runningVersion: '0.4.3',
      versionUpdateLabel: 'Yangi {running}; hozir {version}',
      skipToContentLabel: 'Asosiy qismga o‘tish',
      onReload: () => undefined,
    });
    expect(document.querySelector('[data-version-badge]')!.getAttribute('aria-label')).toBe(
      'Yangi v0.4.3; hozir v0.4.2',
    );
    expect(document.querySelector('a[href="#app-shell-main"]')!.textContent!.trim()).toBe('Asosiy qismga o‘tish');
  });

  it('returns the main region to its top', async () => {
    viewport(Desktop);
    const { wrapper } = await frame();
    const main = document.querySelector('main')!;
    const scrollTo = vi.fn();
    main.scrollTo = scrollTo as never;
    (wrapper.vm as unknown as { scrollToTop: () => void }).scrollToTop();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it('adds and drops the sidebar when the app’s navigation appears at runtime', async () => {
    viewport(Desktop);
    const { wrapper } = await frame({ hasNavigation: false });
    expect(document.querySelector('aside')).toBeNull();
    await wrapper.setProps({ hasNavigation: true });
    await settle();
    expect(document.querySelector('aside')).not.toBeNull();
    expect(toggle()).not.toBeNull();
  });
});

describe('AppFrame hide on scroll', () => {
  /** The window `useHideOnScroll` ignores scroll events for after the bar hides or shows. */
  const SettleMs = 250;
  const HiddenBarClass = '-mt-[calc(var(--frame-bar-height)+env(safe-area-inset-top,0px))]';

  const bar = (): HTMLElement => document.querySelector<HTMLElement>('[data-app-frame-bar]')!;
  const isBarHidden = (): boolean => bar().hasAttribute('data-bar-hidden');

  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * Gives the main region a page far taller than its view, which happy-dom does not lay out, and fakes the timers
   * from here on so the settle window can be stepped. Returns a driver that scrolls the region to `top`.
   */
  function tallRegion(): (top: number) => Promise<void> {
    const main = document.querySelector<HTMLElement>('main')!;
    Object.defineProperty(main, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(main, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(main, 'scrollTop', { configurable: true, writable: true, value: 0 });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    return async (top) => {
      main.scrollTop = top;
      main.dispatchEvent(new Event('scroll'));
      await nextTick();
    };
  }

  it('hides the phone bar past the threshold on the way down and reveals it on the way up', async () => {
    viewport(Phone);
    const { wrapper } = await frame();
    const scrollTo = tallRegion();
    expect(bar().classList.contains('relative')).toBe(true);
    expect(bar().classList.contains('sticky')).toBe(false);
    await scrollTo(40);
    expect(isBarHidden()).toBe(false);
    await scrollTo(200);
    expect(isBarHidden()).toBe(true);
    expect(bar().classList.contains(HiddenBarClass)).toBe(true);
    expect((wrapper.vm as unknown as { isBarHidden: boolean }).isBarHidden).toBe(true);
    vi.advanceTimersByTime(SettleMs);
    await scrollTo(190);
    expect(isBarHidden()).toBe(false);
    expect(bar().classList.contains(HiddenBarClass)).toBe(false);
  });

  it('reveals the bar on scrollToTop and revealBar', async () => {
    viewport(Phone);
    const { wrapper } = await frame();
    const scrollTo = tallRegion();
    const main = document.querySelector('main')!;
    main.scrollTo = vi.fn() as never;
    const handle = wrapper.vm as unknown as { scrollToTop: () => void; revealBar: () => void };
    await scrollTo(200);
    expect(isBarHidden()).toBe(true);
    handle.scrollToTop();
    await nextTick();
    expect(isBarHidden()).toBe(false);
    vi.advanceTimersByTime(SettleMs);
    await scrollTo(400);
    expect(isBarHidden()).toBe(true);
    handle.revealBar();
    await nextTick();
    expect(isBarHidden()).toBe(false);
  });

  it('lets the app’s barClass win over the hidden bar’s margin', async () => {
    viewport(Phone);
    await frame({ barClass: 'mt-0' });
    const scrollTo = tallRegion();
    await scrollTo(200);
    expect(isBarHidden()).toBe(true);
    expect(bar().classList.contains('mt-0')).toBe(true);
    expect(bar().classList.contains(HiddenBarClass)).toBe(false);
  });

  it('never hides the bar with canHideBarOnScroll false', async () => {
    viewport(Phone);
    await frame({ canHideBarOnScroll: false });
    const scrollTo = tallRegion();
    expect(bar().classList.contains('relative')).toBe(false);
    for (const top of [100, 200, 400]) await scrollTo(top);
    expect(isBarHidden()).toBe(false);
  });

  it('never hides the bar in the desktop layout', async () => {
    viewport(Desktop);
    await frame();
    const scrollTo = tallRegion();
    expect(bar().classList.contains('sticky')).toBe(true);
    expect(bar().classList.contains('relative')).toBe(false);
    for (const top of [100, 200, 400]) await scrollTo(top);
    expect(isBarHidden()).toBe(false);
  });
});
