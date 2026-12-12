import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useFilters } from '@src/foundation/selection/hooks/UseFilters';
import type { FilterDescriptor } from '@src/foundation/selection/models/Filter';

type Field = 'name' | 'age';

const Name = { field: 'name', op: 'contains', value: 'an' } as const satisfies FilterDescriptor<Field>;
const Age = { field: 'age', op: 'gt', value: 18 } as const satisfies FilterDescriptor<Field>;

describe('useFilters uncontrolled', () => {
  it('starts empty and appends a clause for a new field', () => {
    const onFiltersChange = vi.fn();
    const controls = useFilters<Field>({ onFiltersChange });
    expect(controls.filters.value).toEqual([]);
    expect(controls.filterFor('name')).toBeUndefined();
    controls.setFilter(Name);
    controls.setFilter(Age);
    expect(controls.filters.value).toEqual([Name, Age]);
    expect(onFiltersChange).toHaveBeenLastCalledWith([Name, Age]);
  });

  it('upserts by field, keeping the clause position', () => {
    const controls = useFilters<Field>({ defaultFilters: [Name, Age] });
    const next = { field: 'name', op: 'equals', value: 'Ann' } as const;
    controls.setFilter(next);
    expect(controls.filters.value).toEqual([next, Age]);
    expect(controls.filterFor('name')).toEqual(next);
  });

  it('keeps several clauses on one field through setFilters, and filterFor returns the first', () => {
    const low = { field: 'age', op: 'gt', value: 18 } as const;
    const high = { field: 'age', op: 'lt', value: 65 } as const;
    const controls = useFilters<Field>();
    controls.setFilters([low, high]);
    expect(controls.filters.value).toEqual([low, high]);
    expect(controls.filterFor('age')).toEqual(low);
  });

  it('removes every clause on a field, and clear drops the rest', () => {
    const onFiltersChange = vi.fn();
    const low = { field: 'age', op: 'gt', value: 18 } as const;
    const high = { field: 'age', op: 'lt', value: 65 } as const;
    const controls = useFilters<Field>({ defaultFilters: [Name, low, high], onFiltersChange });
    controls.removeFilter('age');
    expect(controls.filters.value).toEqual([Name]);
    controls.clear();
    expect(controls.filters.value).toEqual([]);
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
  });

  it('reports nothing when clearing an empty set', () => {
    const onFiltersChange = vi.fn();
    useFilters({ onFiltersChange }).clear();
    expect(onFiltersChange).not.toHaveBeenCalled();
  });
});

describe('useFilters controlled', () => {
  it('stores nothing: it reports the next clauses and shows only what the owner passes', () => {
    const owned = ref<ReadonlyArray<FilterDescriptor<Field>> | undefined>([Name]);
    const onFiltersChange = vi.fn();
    const controls = useFilters<Field>({ filters: owned, onFiltersChange });
    controls.setFilter(Age);
    expect(onFiltersChange).toHaveBeenCalledWith([Name, Age]);
    expect(controls.filters.value).toEqual([Name]);
    owned.value = [Name, Age];
    expect(controls.filterFor('age')).toEqual(Age);
  });

  it('returns to the default clauses when the owner clears its value', () => {
    const owned = ref<ReadonlyArray<FilterDescriptor<Field>> | undefined>([Name]);
    const controls = useFilters<Field>({ filters: owned, defaultFilters: [Age] });
    expect(controls.filters.value).toEqual([Name]);
    owned.value = undefined;
    expect(controls.filters.value).toEqual([Age]);
  });
});
