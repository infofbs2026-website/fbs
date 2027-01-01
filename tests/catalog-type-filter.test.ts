import { describe, expect, it } from 'vitest';
import { selectedPlateTypes, togglePlateType } from '@/modules/marketplace/type-filter';
import { fallbackPlates, filterFallbackPlates } from '@/modules/marketplace/mock-data';

describe('catalog category checkboxes', () => {
  it('toggles individual checkboxes and clears the filter after the last is unchecked', () => {
    expect(togglePlateType(undefined, 'خصوصي')).toBe('خصوصي');
    expect(togglePlateType('خصوصي', 'نقل')).toBe('خصوصي,نقل');
    expect(togglePlateType('خصوصي,نقل', 'خصوصي')).toBe('نقل');
    expect(togglePlateType('نقل', 'نقل')).toBe('');
  });
  it('supports existing category links and deduplicates selections', () => {
    expect(selectedPlateTypes('private,خصوصي,transport,small')).toEqual(['خصوصي', 'صغيرة', 'نقل']);
    expect(selectedPlateTypes('anything,type.ilike.%')).toEqual([]);
  });
  it('includes either selected type and excludes the unchecked type', () => {
    const matches = filterFallbackPlates(fallbackPlates, { type: 'خصوصي,نقل' });
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every(plate => /خصوص|نقل/.test(plate.type))).toBe(true);
    expect(matches.some(plate => /خصوص/.test(plate.type))).toBe(true);
    expect(matches.some(plate => /نقل/.test(plate.type))).toBe(true);
  });
});
