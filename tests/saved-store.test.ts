import { describe, it, expect } from 'vitest';
import { parseSavedIds, savedPlates, isSavedPlateId } from '@/modules/marketplace/saved-store';
import { fallbackPlates } from '@/modules/marketplace/mock-data';

describe('saved store counts', () => {
  it('handles missing, malformed and duplicate storage entries', () => {
    expect(parseSavedIds(null)).toEqual([]);
    expect(parseSavedIds('no-json')).toEqual([]);
    expect(parseSavedIds('{"length":5}')).toEqual([]);
    expect(parseSavedIds('["a",9,"a",null,"b",""]')).toEqual(['a', 'b']);
  });
  it('counts only resolved listings, not ghost IDs, in saved order', () => {
    const [a,b] = fallbackPlates;
    expect(savedPlates([b.id,'missing',a.id], [a,b])).toEqual([b,a]);
    expect(savedPlates(['missing'], [a,b])).toEqual([]);
  });
  it('rejects invalid IDs before a database request', () => {
    expect(isSavedPlateId('a,b')).toBe(false);
    expect(isSavedPlateId('00000000-0000-4000-8000-000000000001')).toBe(true);
  });
});
