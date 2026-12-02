import { tv, type Size, type VariantProps } from '../../../foundation/styles';

/** Defines the Tag color treatment. */
export const TagVariant = {
  /** Refers to the neutral bordered pill. */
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
} as const;

export type TagVariant = (typeof TagVariant)[keyof typeof TagVariant];

/** Defines the Tag silhouette. */
export const TagShape = {
  /** Refers to the default softly rounded rectangle. */
  Default: 'default',
  /** Refers to fully rounded ends — a pill-shaped tag. */
  Pill: 'pill',
} as const;

export type TagShape = (typeof TagShape)[keyof typeof TagShape];

export const tagVariants = tv({
  base: 'inline-flex items-center rounded-md border border-border bg-card font-medium text-card-foreground',
  variants: {
    variant: {
      neutral: '',
      brand: 'border-transparent bg-primary-soft text-primary-soft-foreground',
      success: 'border-transparent bg-success-soft text-success-soft-foreground',
      warning: 'border-transparent bg-warning-soft text-warning-soft-foreground',
      danger: 'border-transparent bg-destructive-soft text-destructive-soft-foreground',
      info: 'border-transparent bg-info-soft text-info-soft-foreground',
    },
    size: {
      sm: 'gap-1 px-2 py-0.5 text-xs',
      md: 'h-7 gap-1.5 px-2.5 text-xs',
      lg: 'h-8 gap-1.5 px-3 text-sm',
    },
    shape: {
      default: '',
      pill: 'rounded-full',
    },
  },
  defaultVariants: {
    variant: 'neutral',
    size: 'sm',
    shape: 'default',
  },
});

export type TagVariants = VariantProps<typeof tagVariants>;

/* Compile-time lock: enum values ≡ tv variant value-set (drift = type error). */
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _assertTagVariant: AssertExact<TagVariant, NonNullable<VariantProps<typeof tagVariants>['variant']>> = true;
const _assertTagShape: AssertExact<TagShape, NonNullable<VariantProps<typeof tagVariants>['shape']>> = true;
/* `size` prop adopts the shared 5-member `Size`; the tv axis styles sm/md/lg, and `xs` and `xl` fall to `sm`. */
const _assertTagSize: [NonNullable<VariantProps<typeof tagVariants>['size']>] extends [Size] ? true : never = true;
void _assertTagVariant;
void _assertTagShape;
void _assertTagSize;
