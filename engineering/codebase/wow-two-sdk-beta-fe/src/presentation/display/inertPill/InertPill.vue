<script lang="ts">
import type { Size, SurfaceBlur } from '../../../foundation/styles';
import type { InertPillBorderStyle, InertPillShape, InertPillVariant } from './InertPill.variants';

export interface InertPillProps {
  /** The color treatment. */
  readonly variant?: InertPillVariant;
  /** The size step. */
  readonly size?: Size;
  /** Draws the pill's border in its tint's colour — a status pill rather than a plain label. */
  readonly isOutlined?: boolean;
  /** The border's line style wherever the pill draws one. Default `solid`. */
  readonly borderStyle?: InertPillBorderStyle;
  /** The quieter text after the label — a version, a count, a state's word. The `detail` slot is the rich override. */
  readonly detail?: string;
  /** Turns the leading icon slowly — a state still in progress; it holds still under reduced motion. */
  readonly isSpinning?: boolean;
  /** Draws the pill as its placeholder; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
  /** Lets the pill shrink below its copy in a flex row and cuts the label with an ellipsis; the leading icon stays. */
  readonly isShrinkable?: boolean;
  /** The silhouette: `default`, or `square` / `circle` for an icon-only pill as wide as the size step is tall. */
  readonly shape?: InertPillShape;
  /** The backdrop blur behind the pill, a `SurfaceBlur` member; absent draws none. Its own axis beside `variant`. */
  readonly blur?: SurfaceBlur;
  /** Wraps long copy onto more lines instead of cutting it; the pill grows and its size step is the minimum height. */
  readonly isWrapping?: boolean;
  /** Makes the pill a tab stop with the keyboard focus ring — a pill that is a tooltip's trigger. */
  readonly isFocusable?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useSlots, useTemplateRef } from 'vue';
import { FocusRing, cn } from '../../../foundation/styles';
import { renderableChildren } from '../../../foundation/primitives';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import {
  inertPillLeadingInset,
  inertPillLeadingSize,
  inertPillVariants,
  isTintedInertPill,
  type InertPillVariants,
} from './InertPill.variants';

/**
 * Renders a non-interactive pill marking a status or category — optionally with a leading icon and a quieter detail
 * after the label, so a status reads by shape as well as colour.
 *
 * Use `Tag` for the clickable pill, `Alert*` for severity-tinted callouts at message scale.
 */
defineOptions({ name: 'InertPill', inheritAttrs: false });

defineSlots<{
  /** The pill copy — React's `children`. */
  default(): unknown;
  /** The leading icon; decorative, so the label must carry the meaning. */
  leading?(): unknown;
  /** The rich override for the `detail` prop. */
  detail?(): unknown;
}>();

const props = withDefaults(defineProps<InertPillProps>(), {
  isOutlined: false,
  borderStyle: 'solid',
  detail: undefined,
  isSpinning: false,
  isSkeleton: undefined,
  isShrinkable: false,
  shape: 'default',
  isWrapping: false,
  isFocusable: false,
});

const attrs = useAttrs();
const slots = useSlots();
const el = useTemplateRef<HTMLSpanElement>('el');
const skeleton = useSkeletonState(() => props.isSkeleton);

/** Whether the pill has copy — an empty one still loading keeps a short stand-in width. Read during render. */
const hasContent = (): boolean => renderableChildren(slots.default?.()).length > 0;

const variant = computed(() => props.variant ?? 'neutral');
const size = computed(() => (props.size === 'sm' || props.size === 'lg' || props.size === 'xl' ? props.size : 'md'));
const isIconOnly = computed(() => props.shape !== 'default');
const isShrinking = computed(() => props.isShrinkable && !props.isWrapping);
const hasLeading = computed(() => Boolean(slots.leading));
const hasDetail = computed(() => Boolean(props.detail) || Boolean(slots.detail));
/** Whether the label sits in its own truncating span: a leading icon or detail beside it, or a shrinkable pill. */
const hasParts = computed(() => hasLeading.value || hasDetail.value || isShrinking.value);

/* The placeholder merges last: the pill keeps its size, padding and radius while its fill and copy are masked. */
const classes = computed(() =>
  cn(
    inertPillVariants({
      variant: variant.value,
      size: props.size as InertPillVariants['size'],
      isOutlined: props.isOutlined,
      borderStyle: props.borderStyle,
      isShrinkable: isShrinking.value,
      shape: props.shape,
      blur: props.blur,
      isWrapping: props.isWrapping,
    }),
    (hasLeading.value || hasDetail.value) && !props.isWrapping && 'whitespace-nowrap',
    props.isFocusable && FocusRing.Default,
    attrs.class as string | undefined,
    skeleton.boxClass.value,
  ),
);

const leadingClasses = computed(() =>
  cn(
    'inline-flex shrink-0',
    !isIconOnly.value && inertPillLeadingInset,
    inertPillLeadingSize[size.value],
    props.isSpinning && 'animate-spin [animation-duration:2s] motion-reduce:animate-none',
  ),
);

/* A tinted pill keeps its tint on the detail; a neutral one mutes it beside the label. */
const detailClasses = computed(() =>
  cn('min-w-0 truncate font-normal tabular-nums', !isTintedInertPill(variant.value) && 'text-muted-foreground'),
);

/** Everything but `class`, which is re-applied through `cn` above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

defineExpose({ el });
</script>

<template>
  <span
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-hidden="skeleton.isSkeleton.value || undefined"
    :data-variant="variant"
    :tabindex="props.isFocusable ? 0 : undefined"
    v-bind="rest"
    :class="classes"
    ><span v-if="skeleton.isSkeleton.value && !hasContent()" class="inline-block w-[4ch]">&nbsp;</span
    ><template v-else-if="hasParts"
      ><span v-if="hasLeading" data-pill-leading aria-hidden="true" :class="leadingClasses"
        ><slot name="leading" /></span
      ><span data-pill-label :class="props.isWrapping ? 'min-w-0' : 'min-w-0 truncate'"><slot /></span
      ><span v-if="hasDetail" data-detail :class="detailClasses"
        ><slot name="detail">{{ props.detail }}</slot></span
      ></template
    ><slot v-else
  /></span>
</template>
