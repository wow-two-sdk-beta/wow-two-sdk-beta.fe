import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useSort } from '@src/foundation/selection/hooks/UseSort';
import { SortDirection, type SortDescriptor } from '@src/foundation/selection/models/Sort';

describe('useSort uncontrolled', () => {
  it('starts unsorted and cycles one field through asc, desc and none', () => {
    const onSortChange = vi.fn();
    const controls = useSort<'name' | 'age'>({ onSortChange });
    expect(controls.descriptors.value).toEqual([]);
    expect(controls.directionFor('name')).toBeNull();
    expect(controls.indexFor('name')).toBe(-1);

    controls.toggle('name');
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
    controls.toggle('name');
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    controls.toggle('name');
    expect(controls.descriptors.value).toEqual([]);
    expect(onSortChange).toHaveBeenCalledTimes(3);
    expect(onSortChange).toHaveBeenLastCalledWith([]);
  });

  it('replaces the ordering with a newly clicked field unless isMulti is set', () => {
    const controls = useSort<'name' | 'age'>();
    controls.toggle('name');
    controls.toggle('age');
    expect(controls.descriptors.value).toEqual([{ field: 'age', direction: 'asc' }]);
  });

  it('keeps precedence in click order when isMulti is set, and follows a reactive flag', () => {
    const isMulti = ref(true);
    const controls = useSort<'name' | 'age'>({ isMulti });
    controls.toggle('name');
    controls.toggle('age');
    controls.toggle('name');
    expect(controls.descriptors.value).toEqual([
      { field: 'name', direction: 'desc' },
      { field: 'age', direction: 'asc' },
    ]);
    expect(controls.indexFor('age')).toBe(1);

    isMulti.value = false;
    controls.toggle('age');
    expect(controls.descriptors.value).toEqual([{ field: 'age', direction: 'desc' }]);
  });

  it('seeds from defaultSort, then setSort and clear overwrite it', () => {
    const onSortChange = vi.fn();
    const defaultSort: ReadonlyArray<SortDescriptor<'name'>> = [{ field: 'name', direction: 'desc' }];
    const controls = useSort<'name'>({ defaultSort, onSortChange });
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    controls.setSort([{ field: 'name', direction: 'asc' }]);
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
    controls.clear();
    expect(controls.descriptors.value).toEqual([]);
    expect(onSortChange).toHaveBeenCalledTimes(2);
  });

  it('does not report a clear when nothing is sorted', () => {
    const onSortChange = vi.fn();
    useSort({ onSortChange }).clear();
    expect(onSortChange).not.toHaveBeenCalled();
  });
});

describe('useSort controlled', () => {
  it('stores nothing: it reports the next ordering and shows only what the owner passes', () => {
    const owned = ref<ReadonlyArray<SortDescriptor<'name'>> | undefined>([]);
    const onSortChange = vi.fn();
    const controls = useSort<'name'>({ sort: owned, onSortChange });
    controls.toggle('name');
    expect(onSortChange).toHaveBeenCalledWith([{ field: 'name', direction: 'asc' }]);
    expect(controls.descriptors.value).toEqual([]);
    owned.value = [{ field: 'name', direction: 'asc' }];
    expect(controls.indexFor('name')).toBe(0);
  });

  it('returns to the default ordering when the owner clears its value', () => {
    const owned = ref<ReadonlyArray<SortDescriptor<'name'>> | undefined>([{ field: 'name', direction: 'desc' }]);
    const controls = useSort<'name'>({ sort: owned, defaultSort: [{ field: 'name', direction: 'asc' }] });
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    owned.value = undefined;
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
  });
});
