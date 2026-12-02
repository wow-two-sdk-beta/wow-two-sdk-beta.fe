import { tv, Size, SurfaceStyle, type VariantProps } from '../../../foundation/styles';

/** Defines the InertPill color treatment. */
export const InertPillVariant = {
  /** Refers to the neutral grey fill. */
  Neutral: 'neutral',
  /** Refers to the primary brand tint. */
  Brand: 'brand',
  /** Refers to the positive / confirmation tint. */
  Success: 'success',
  /** Refers to the caution tint. */
  Warning: 'warning',
  /** Refers to the destructive / error tint. */
  Danger: 'danger',
  /** Refers to the informational tint. */
  Info: 'info',
  /** Refers to a bordered, transparent fill. */
  Outline: 'outline',
  /** Refers to the card fill with the body text — a calm status that lets its icon carry the colour. */
  Surface: 'surface',
  /** Refers to a transparent fill with muted text — a state that asks for no attention. */
  Quiet: 'quiet',
  /**
   * Refers to the SDK's `SurfaceStyle.Tint` style — a light wash and edge over a dark shade, white text, no blur; a
   * pill laid over imagery. Tuned by `--tint-shade`, `--tint-wash`, `--tint-edge` and `--tint-text`.
   */
  Tint: 'tint',
  /**
   * Refers to the SDK's `SurfaceStyle.Frost` style — a light fill and edge, white text, no shade, no blur; a pill on an
   * already blurred dark panel. Tuned by `--frost-fill`, `--frost-edge` and `--frost-text`.
   */
  Frost: 'frost',
  /** Refers to a success-tinted translucent wash with light text, a border, a blur — a positive pill over imagery. */
  GlassSuccess: 'glassSuccess',
} as const;

export type InertPillVariant = (typeof InertPillVariant)[keyof typeof InertPillVariant];

/** Defines the InertPill outline's line style; it shows wherever the pill draws a border. */
export const InertPillBorderStyle = {
  /** Refers to a solid outline. */
  Solid: 'solid',
  /** Refers to a dashed outline — a state that has not happened, such as nothing applied. */
  Dashed: 'dashed',
  /** Refers to a dotted outline — a state nobody can tell, such as unknown. */
  Dotted: 'dotted',
} as const;

export type InertPillBorderStyle = (typeof InertPillBorderStyle)[keyof typeof InertPillBorderStyle];

export const inertPillVariants = tv({
  base: 'inline-flex max-w-full items-center rounded-full font-semibold',
  variants: {
    variant: {
      neutral: 'bg-muted text-foreground',
      brand: 'bg-primary-soft text-primary-soft-foreground',
      success: 'bg-success-soft text-success-soft-foreground',
      warning: 'bg-warning-soft text-warning-soft-foreground',
      danger: 'bg-destructive-soft text-destructive-soft-foreground',
      info: 'bg-info-soft text-info-soft-foreground',
      outline: 'border border-border text-foreground',
      surface: 'bg-card text-foreground',
      quiet: 'bg-transparent text-muted-foreground',
      /* Over-media variants take the SDK's styles from `index.css`, border built in; `isOutlined` adds nothing. The
         look is tuned by the `--tint-*` and `--frost-*` custom properties, not by classes: `tint` is the frost wash
         and edge over a shade, so a pill over an image matches the frost pills on a card's dark panel. */
      tint: SurfaceStyle.Tint,
      frost: SurfaceStyle.Frost,
      glassSuccess: 'border border-success/50 bg-success-900/60 text-success-50 backdrop-blur-md',
    },
    size: {
      sm: 'h-5 gap-1 px-2 text-xs',
      md: 'h-6 gap-1.5 px-2.5 text-xs',
      lg: 'h-7 gap-1.5 px-3 text-sm',
    },
    isOutlined: {
      true: 'border',
      false: '',
    },
    borderStyle: {
      solid: '',
      dashed: 'border-dashed',
      dotted: 'border-dotted',
    },
    /* The pill may shrink below its copy in a flex row; the label then cuts with an ellipsis. */
    isShrinkable: {
      true: 'min-w-0 shrink whitespace-nowrap',
      false: '',
    },
  },
  compoundVariants: [
    /* The outline takes the tint's own colour, a step stronger than its fill; neutral fills keep the plain border. */
    { isOutlined: true, variant: ['neutral', 'surface', 'quiet', 'outline'], class: 'border-border' },
    { isOutlined: true, variant: 'brand', class: 'border-primary/40' },
    { isOutlined: true, variant: 'success', class: 'border-success/40' },
    { isOutlined: true, variant: 'warning', class: 'border-warning/45' },
    { isOutlined: true, variant: 'danger', class: 'border-destructive/45' },
    { isOutlined: true, variant: 'info', class: 'border-info/40' },
  ],
  defaultVariants: {
    variant: 'neutral',
    size: 'md',
    isOutlined: false,
    borderStyle: 'solid',
    isShrinkable: false,
  },
});

/** Pulls the leading icon back by its glyph's side bearing, so its ink gap matches the label's end gap. */
export const inertPillLeadingInset = '-ms-[1.5px]';

/** The leading icon's box per size step; an icon the caller sizes itself keeps its own size. */
export const inertPillLeadingSize = {
  sm: '[&>svg]:size-3',
  md: '[&>svg]:size-3.5',
  lg: '[&>svg]:size-4',
} as const;

/** Whether a variant sets its own text colour, so the detail keeps it instead of turning muted — tint, frost too. */
export function isTintedInertPill(variant: InertPillVariant): boolean {
  return variant !== 'neutral' && variant !== 'outline' && variant !== 'surface' && variant !== 'quiet';
}

export type InertPillVariants = VariantProps<typeof inertPillVariants>;

/* Compile-time lock: enum values ≡ tv variant value-set (drift = type error). */
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _assertInertPillVariant: AssertExact<
  InertPillVariant,
  NonNullable<VariantProps<typeof inertPillVariants>['variant']>
> = true;
const _assertInertPillBorderStyle: AssertExact<
  InertPillBorderStyle,
  NonNullable<VariantProps<typeof inertPillVariants>['borderStyle']>
> = true;
/* `size` prop adopts the shared 5-member `Size`; the tv axis only styles sm/md/lg (widening is intentional). */
const _assertInertPillSize: [NonNullable<VariantProps<typeof inertPillVariants>['size']>] extends [Size]
  ? true
  : never = true;
void _assertInertPillVariant;
void _assertInertPillBorderStyle;
void _assertInertPillSize;
