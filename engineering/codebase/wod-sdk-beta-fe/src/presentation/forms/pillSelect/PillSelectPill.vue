<script lang="ts">
import type { PillSelectOption } from './PillSelect.vue';

/** Defines props for one pill inside a `PillSelect` field: a chosen option, or the `+N` of the hidden ones. */
export interface PillSelectPillProps {
  /** The chosen option the pill shows. Unset, the pill is the `+N` one and reads `moreCount`. */
  readonly option?: PillSelectOption;

  /** Whether the chosen option holds no rows — its `count` is exactly `0` — so the pill reads muted. */
  readonly isEmpty?: boolean;

  /** The number of chosen options the field has no room for; the `+N` pill shows it. */
  readonly moreCount?: number;

  /** The `+N` pill's accessible name, such as `3 more selected`. */
  readonly moreLabel?: string;
}
</script>

<script setup lang="ts">
import { useLocaleFormatters } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';

/**
 * Renders one pill of a `PillSelect` field. An icon-only pill has a fixed square size and uses the option label as its
 * accessible name. Text and overflow pills grow with their labels.
 */
defineOptions({ name: 'PillSelectPill' });

withDefaults(defineProps<PillSelectPillProps>(), {
  option: undefined,
  isEmpty: false,
  moreCount: undefined,
  moreLabel: undefined,
});

const formatters = useLocaleFormatters();
</script>

<template>
  <span
    v-if="option"
    :role="option.icon ? 'img' : undefined"
    :aria-label="option.icon ? option.label : undefined"
    :title="option.hint ? undefined : option.label"
    :data-empty="isEmpty ? '' : undefined"
    data-pill-select-pill
    class="inline-flex h-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-medium whitespace-nowrap text-primary-soft-foreground data-[empty]:text-muted-foreground data-[empty]:opacity-60"
    :class="option.icon ? 'w-6' : 'max-w-32 min-w-6 px-1.5'"
  >
    <Icon v-if="option.icon" :icon="option.icon" :size="14" />
    <span v-else class="truncate">{{ option.label }}</span>
  </span>
  <span
    v-else
    role="img"
    :aria-label="moreLabel"
    data-pill-select-more
    class="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground"
  >
    +{{ formatters.number(moreCount ?? 0) }}
  </span>
</template>
