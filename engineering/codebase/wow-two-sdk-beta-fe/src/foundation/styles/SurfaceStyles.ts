/* Provides the cross-domain surface style engine — variant × tone × radius × padding × elevation. */

import { tv, type VariantProps } from './Tv';
import { Tones } from './constants/Tones';
import { SurfaceBlur } from './enums/SurfaceBlur';
import { SurfaceStyle } from './enums/SurfaceStyle';
import { Tone } from './enums/StyleTokens';

/**
 * Defines the visual-recipe axis of a surface (solid · soft · surface · outline · glass · etc.).
 *
 * The four glass recipes read the theme's glass strength — the `--glass-*` custom properties in `index.css` — and blur
 * what is behind them with `SurfaceBlur.Default`, the theme's `--blur` and `--blur-saturate`; `tint` and `frost` pick
 * the `SurfaceStyle.Tint` and `SurfaceStyle.Frost` styles, whose `--tint-*` and `--frost-*` knobs tune them, not the
 * theme's tone.
 */
export const SurfaceVariant = {
  /** Refers to an opaque fill, no border, light shadow. */
  Solid: 'solid',
  /** Refers to a muted/tinted fill, no border, light shadow. */
  Soft: 'soft',
  /** Refers to an opaque fill + visible border + medium shadow. */
  Surface: 'surface',
  /** Refers to an opaque popover fill + stronger border + heavy shadow — open menus, listboxes and popovers. */
  Raised: 'raised',
  /** Refers to a transparent fill + visible border. */
  Outline: 'outline',
  /** Refers to a translucent + blur fill, no border, medium shadow — the theme's `--glass-fill` strength. */
  Glass: 'glass',
  /** Refers to a translucent + blur fill + subtle border. */
  GlassOutline: 'glass-outline',
  /**
   * Refers to the sidebar glass — `--glass-side-fill` and the theme's blur, no border, no shadow; opaque under reduced
   * transparency.
   */
  GlassSide: 'glass-side',
  /**
   * Refers to the menu glass — `--glass-menu-fill`, the theme's blur, the `--glass-edge` hairline and
   * `--glass-menu-shadow`; opaque under reduced transparency. For menus, popovers and phone sheets.
   */
  GlassMenu: 'glass-menu',
  /**
   * Refers to the `SurfaceStyle.Tint` style — a light wash and edge over a dark shade, white text, no blur; for a
   * surface laid over imagery. Tuned by `--tint-shade`, `--tint-wash`, `--tint-edge` and `--tint-text`.
   */
  Tint: 'tint',
  /**
   * Refers to the `SurfaceStyle.Frost` style — a light fill and edge, white text, no shade, no blur; for a surface on
   * an already dark or blurred panel. Tuned by `--frost-fill`, `--frost-edge` and `--frost-text`.
   */
  Frost: 'frost',
  /** Refers to an opaque fill, no border, heavy shadow. */
  Elevated: 'elevated',
  /** Refers to an opaque fill, no border, no shadow. */
  Flat: 'flat',
  /** Refers to a low-alpha tinted fill + neutral border, no shadow. */
  Subtle: 'subtle',
} as const;

export type SurfaceVariant = (typeof SurfaceVariant)[keyof typeof SurfaceVariant];

/** Provides the tailwind-variants config for every "block with a visual treatment" surface. */
export const surfaceVariants = tv({
  base: 'outline-hidden transition-colors',
  variants: {
    variant: {
      /* Opaque fill, no border, light shadow — tooltips and inline pills. */
      solid: 'shadow-sm',
      /* Muted/tinted fill, no border, light shadow — chat bubbles, inline groups. */
      soft: 'shadow-sm',
      /* Opaque fill + visible border + medium shadow — cards, panels, toasts. */
      surface: 'border shadow-md',
      /* Opaque popover fill + stronger border + large shadow — the default for floating menus and popovers, so an
         open list reads as raised over the form fields it covers. */
      raised: 'border shadow-lg',
      /* Transparent fill + visible border — static cards, embedded info blocks. */
      outline: 'border bg-transparent',
      /* Translucent + blur, no border, medium shadow — image overlays. The blur and saturation are the theme's. */
      glass: `${SurfaceBlur.Default} shadow-md`,
      /* Translucent + blur + subtle border — premium / hero overlays. */
      'glass-outline': `border ${SurfaceBlur.Default} shadow-md`,
      /* The sidebar style, the theme's blur and edge colour; no border width, no shadow. */
      'glass-side': `${SurfaceStyle.GlassSide} ${SurfaceBlur.Default} border-glass-edge`,
      /* The menu style and the theme's blur, with its hairline and menu shadow. */
      'glass-menu': `${SurfaceStyle.GlassMenu} ${SurfaceBlur.Default} border border-glass-edge shadow-(--glass-menu-shadow)`,
      /* Wash and edge over a shade, white text, no blur, no shadow. */
      tint: SurfaceStyle.Tint,
      /* Fill and edge, white text, no shade, no blur, no shadow. */
      frost: SurfaceStyle.Frost,
      /* Opaque fill, no border, heavy shadow — modals, drawers, command palette. */
      elevated: 'shadow-xl',
      /* Opaque fill, no border, no shadow — embedded sub-panels inside another surface. */
      flat: '',
      /* Low-alpha tinted fill + neutral border, no shadow — section bands, tinted panels. */
      subtle: 'border',
    },

    tone: { neutral: '', primary: '', danger: '', success: '', warning: '', info: '' },

    radius: {
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-2xl',
      full: 'rounded-full',
    },

    padding: {
      none: 'p-0',
      xs: 'p-1',
      sm: 'p-2',
      md: 'p-3',
      lg: 'p-4',
      xl: 'p-6',
      '2xl': 'p-8',
    },

    /* Optional shadow override — beats variant's default shadow via tailwind-merge precedence. */
    elevation: {
      0: 'shadow-none',
      1: 'shadow-sm',
      2: 'shadow-md',
      3: 'shadow-lg',
      4: 'shadow-xl',
      5: 'shadow-2xl',
    },

    /* Optional ambient treatment — layers over the variant's bg-color/shadow. */
    ambient: {
      none: '',
      sheen: 'surface-sheen',
      glow: 'surface-glow',
      bevel: 'surface-bevel',
    },
  },

  compoundVariants: [
    /* solid / elevated / flat share the same palette — opaque tone bg + tone foreground. */
    { variant: ['solid', 'elevated', 'flat'], tone: 'neutral', class: Tones.solid.neutral },
    { variant: ['solid', 'elevated', 'flat'], tone: 'primary', class: Tones.solid.primary },
    { variant: ['solid', 'elevated', 'flat'], tone: 'danger', class: Tones.solid.danger },
    { variant: ['solid', 'elevated', 'flat'], tone: 'success', class: Tones.solid.success },
    { variant: ['solid', 'elevated', 'flat'], tone: 'warning', class: Tones.solid.warning },
    { variant: ['solid', 'elevated', 'flat'], tone: 'info', class: Tones.solid.info },

    /* soft — muted/tinted bg, tone-readable text. */
    { variant: 'soft', tone: 'neutral', class: Tones.soft.neutral },
    { variant: 'soft', tone: 'primary', class: Tones.soft.primary },
    { variant: 'soft', tone: 'danger', class: Tones.soft.danger },
    { variant: 'soft', tone: 'success', class: Tones.soft.success },
    { variant: 'soft', tone: 'warning', class: Tones.soft.warning },
    { variant: 'soft', tone: 'info', class: Tones.soft.info },

    /* surface — popover bg + tone-accent border. */
    { variant: 'surface', tone: 'neutral', class: Tones.surface.neutral },
    { variant: 'surface', tone: 'primary', class: Tones.surface.primary },
    { variant: 'surface', tone: 'danger', class: Tones.surface.danger },
    { variant: 'surface', tone: 'success', class: Tones.surface.success },
    { variant: 'surface', tone: 'warning', class: Tones.surface.warning },
    { variant: 'surface', tone: 'info', class: Tones.surface.info },

    /* raised — popover bg + stronger tone border. */
    { variant: 'raised', tone: 'neutral', class: Tones.raised.neutral },
    { variant: 'raised', tone: 'primary', class: Tones.raised.primary },
    { variant: 'raised', tone: 'danger', class: Tones.raised.danger },
    { variant: 'raised', tone: 'success', class: Tones.raised.success },
    { variant: 'raised', tone: 'warning', class: Tones.raised.warning },
    { variant: 'raised', tone: 'info', class: Tones.raised.info },

    /* outline — transparent fill, tone border + tone text. */
    { variant: 'outline', tone: 'neutral', class: Tones.outline.neutral },
    { variant: 'outline', tone: 'primary', class: Tones.outline.primary },
    { variant: 'outline', tone: 'danger', class: Tones.outline.danger },
    { variant: 'outline', tone: 'success', class: Tones.outline.success },
    { variant: 'outline', tone: 'warning', class: Tones.outline.warning },
    { variant: 'outline', tone: 'info', class: Tones.outline.info },

    /* glass — translucent tinted fill + blur. */
    { variant: 'glass', tone: 'neutral', class: Tones.glass.neutral },
    { variant: 'glass', tone: 'primary', class: Tones.glass.primary },
    { variant: 'glass', tone: 'danger', class: Tones.glass.danger },
    { variant: 'glass', tone: 'success', class: Tones.glass.success },
    { variant: 'glass', tone: 'warning', class: Tones.glass.warning },
    { variant: 'glass', tone: 'info', class: Tones.glass.info },

    /* glass-outline — glass + tone border at 50% alpha. */
    { variant: 'glass-outline', tone: 'neutral', class: Tones.glassOutline.neutral },
    { variant: 'glass-outline', tone: 'primary', class: Tones.glassOutline.primary },
    { variant: 'glass-outline', tone: 'danger', class: Tones.glassOutline.danger },
    { variant: 'glass-outline', tone: 'success', class: Tones.glassOutline.success },
    { variant: 'glass-outline', tone: 'warning', class: Tones.glassOutline.warning },
    { variant: 'glass-outline', tone: 'info', class: Tones.glassOutline.info },

    /* glass-side / glass-menu — the material paints the neutral fill; a tone tints it like `glass`. */
    { variant: 'glass-side', tone: 'neutral', class: 'text-card-foreground' },
    { variant: 'glass-menu', tone: 'neutral', class: 'text-popover-foreground' },
    { variant: ['glass-side', 'glass-menu'], tone: 'primary', class: Tones.glass.primary },
    { variant: ['glass-side', 'glass-menu'], tone: 'danger', class: Tones.glass.danger },
    { variant: ['glass-side', 'glass-menu'], tone: 'success', class: Tones.glass.success },
    { variant: ['glass-side', 'glass-menu'], tone: 'warning', class: Tones.glass.warning },
    { variant: ['glass-side', 'glass-menu'], tone: 'info', class: Tones.glass.info },

    /* subtle — low-alpha tinted fill + neutral border, no shadow. */
    { variant: 'subtle', tone: 'neutral', class: Tones.subtle.neutral },
    { variant: 'subtle', tone: 'primary', class: Tones.subtle.primary },
    { variant: 'subtle', tone: 'danger', class: Tones.subtle.danger },
    { variant: 'subtle', tone: 'success', class: Tones.subtle.success },
    { variant: 'subtle', tone: 'warning', class: Tones.subtle.warning },
    { variant: 'subtle', tone: 'info', class: Tones.subtle.info },
  ],

  defaultVariants: {
    variant: 'surface',
    tone: 'neutral',
    radius: 'md',
    padding: 'none',
  },
});

/** Represents the union of every surface variant prop. */
export type SurfaceVariants = VariantProps<typeof surfaceVariants>;

/* Compile-time lock: enum values ≡ tv variant/tone value-sets (drift = type error). */
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _assertSurfaceVariant: AssertExact<
  SurfaceVariant,
  NonNullable<VariantProps<typeof surfaceVariants>['variant']>
> = true;
const _assertSurfaceTone: AssertExact<SurfaceTone, NonNullable<VariantProps<typeof surfaceVariants>['tone']>> = true;
void _assertSurfaceVariant;
void _assertSurfaceTone;

/** Represents the semantic colour axis — the shared `Tone` (neutral · primary · danger · success · warning · info). */
export type SurfaceTone = Tone;

/** Represents the corner-roundness axis (none · sm · md · lg · xl · 2xl · full). */
export type SurfaceRadius = NonNullable<SurfaceVariants['radius']>;

/** Represents the interior-padding axis (none · xs · sm · md · lg · xl · 2xl). */
export type SurfacePadding = NonNullable<SurfaceVariants['padding']>;

/** Represents the shadow-depth override (0–5); omitted means the variant decides. */
export type SurfaceElevation = NonNullable<SurfaceVariants['elevation']>;

/** Represents the optional ambient treatment (none · sheen · glow · bevel); omitted = none. */
export type SurfaceAmbient = NonNullable<SurfaceVariants['ambient']>;
