<script lang="ts">
import type { Size } from '../../../foundation/styles';
import type { TagShape, TagVariant } from './Tag.variants';

export interface TagProps {
  /** The color treatment. */
  readonly variant?: TagVariant;

  /** The size step: `sm` (default, the compact tag), `md` or `lg`; other steps draw `sm`. */
  readonly size?: Size;

  /** The silhouette: `default`, or `pill` for fully rounded ends. */
  readonly shape?: TagShape;

  /** The accessible label for the close button. Default `"Remove"`. */
  readonly closeLabel?: string;
}
</script>

<script setup lang="ts">
import { useLocaleDefaults } from '../../../foundation/i18n';
import { computed, getCurrentInstance, useAttrs, useTemplateRef } from 'vue';
import { X } from 'lucide-vue-next';
import { cn } from '../../../foundation/styles';
import { Icon } from '../../../foundation/icons';
import { tagVariants, type TagVariants } from './Tag.variants';

const CloseIcon = X;

/**
 * Renders a pill with an optional close button, shown only when the consumer binds `@close`.
 *
 * The close button is a raw `<button>` to keep the strict atom rule — `Tag` is L3, so importing `Button` would make
 * this an atom-on-atom composition. It stays 16px: under a coarse pointer an invisible 44px square centred on it
 * (`pointer-coarse:after:`) takes the tap, so the dense pill keeps its height.
 */
defineOptions({ name: 'Tag', inheritAttrs: false });

/** The tag copy — React's optional `children`. */
defineSlots<{ default?(): unknown }>();

const componentProps = withDefaults(defineProps<TagProps>(), {});
const props = useLocaleDefaults(componentProps, 'Tag', { closeLabel: 'Remove' });

/** Replaces React's `onClose`; omitting `@close` omits the close button. */
const emit = defineEmits<{
  /** Fires when the close (×) button is clicked. */
  close: [];
}>();

const attrs = useAttrs();
const instance = getCurrentInstance();
const el = useTemplateRef<HTMLSpanElement>('el');

/**
 * Mirrors React's `onClose && <button/>` guard — the close button renders only
 * when the consumer bound `@close`. Read through a call, not a cached computed:
 * `instance.vnode` is replaced on every re-render.
 */
const hasClose = () => Boolean(instance?.vnode.props?.onClose);

const classes = computed(() =>
  cn(
    tagVariants({
      variant: props.variant,
      size: props.size === 'md' || props.size === 'lg' ? (props.size as TagVariants['size']) : 'sm',
      shape: props.shape,
    }),
    attrs.class as string | undefined,
  ),
);

/** Everything but `class`, which is re-applied through `cn` above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <slot />
    <button
      v-if="hasClose()"
      type="button"
      :aria-label="props.closeLabel"
      class="-mr-1 inline-flex h-4 w-4 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2"
      @click="emit('close')"
    >
      <Icon :icon="CloseIcon" :size="12" />
    </button>
  </span>
</template>
