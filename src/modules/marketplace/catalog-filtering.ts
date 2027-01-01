import type { MarketplacePlate, MarketplaceQuery, MarketplaceResult } from './types';
import { parsePlateSearch, matchesPlateSearch } from './plate-search';
import { plateTypeOptions, selectedPlateTypes } from './type-filter';

export const pricePresets = [
  { id: 'under_15k', label: 'أقل من 15,000', min: null, max: 15000, exclusive: true },
  { id: '15k_50k', label: '15,000 – 50,000', min: 15000, max: 50000, exclusive: false },
  { id: '50k_150k', label: '50,000 – 150,000', min: 50000, max: 150000, exclusive: false },
  { id: '150k_500k', label: '150,000 – 500,000', min: 150000, max: 500000, exclusive: false },
  { id: 'over_500k', label: 'أكثر من 500,000', min: 500000, max: null, exclusive: true },
] as const;

export const letterPatterns = [
  { id: '3_same', label: '3 حروف متطابقة', hint: 'ب ب ب' },
  { id: '2_same', label: 'حرفان متطابقان', hint: 'ب س س' },
  { id: 'first_last_same', label: 'أول وآخر حرف', hint: 'ق ص ق' },
  { id: 'all_diff', label: 'حروف مختلفة', hint: 'ف ب س' },
] as const;
export const numberPatterns = [
  { id: '4_same', label: '4 أرقام متطابقة', hint: '7777' },
  { id: '3_same', label: '3 أرقام متطابقة', hint: '333' },
  { id: '2_same', label: 'رقمان متطابقان', hint: '99' },
  { id: 'first_last_same', label: 'أول وآخر رقم', hint: '1001' },
  { id: 'sequence', label: 'تسلسل رقمي', hint: '1234' },
  { id: 'all_diff', label: 'أرقام مختلفة', hint: '5827' },
] as const;

export function splitValues(value?: string | string[]) {
  return [...new Set((Array.isArray(value) ? value : (value ?? '').split(',')).map(v => v.trim()).filter(Boolean))];
}

export function priceBounds(value?: string) {
  return pricePresets.find(preset => preset.id === value);
}

export function matchesLetterPattern(letters: string[], id: string) {
  if (letters.length !== 3) return false;
  const unique = new Set(letters).size;
  return id === '3_same' ? unique === 1 : id === '2_same' ? unique === 2
    : id === 'first_last_same' ? letters[0] === letters[2] : id === 'all_diff' ? unique === 3 : false;
}

export function matchesNumberPattern(value: string, id: string) {
  const digits = [...value];
  if (!digits.length) return false;
  const unique = new Set(digits).size;
  const max = Math.max(...digits.map(d => digits.filter(v => v === d).length));
  if (id === '4_same') return digits.length === 4 && unique === 1;
  if (id === '3_same') return max >= 3;
  if (id === '2_same') return max >= 2;
  if (id === 'first_last_same') return digits.length >= 2 && digits[0] === digits.at(-1);
  if (id === 'all_diff') return unique === digits.length;
  return id === 'sequence' && digits.length >= 2 && [1,-1].some(step => digits.every((d,i) => i === 0 || Number(d) === Number(digits[i-1]) + step));
}

export function filterPatterns(rows: MarketplacePlate[], query: MarketplaceQuery) {
  const letters = splitValues(query.lettersPattern).filter(id => letterPatterns.some(p => p.id === id));
  const numbers = splitValues(query.numbersPattern).filter(id => numberPatterns.some(p => p.id === id));
  return rows.filter(plate => (!letters.length || letters.some(id => matchesLetterPattern(plate.lettersAr,id) || matchesLetterPattern(plate.lettersEn,id)))
    && (!numbers.length || numbers.some(id => matchesNumberPattern(plate.numbers,id))));
}

/** Only use on a complete, bounded public catalog snapshot. Never filter a single page. */
export function filterCatalogSnapshot(snapshot: MarketplaceResult, query: MarketplaceQuery): MarketplaceResult {
  const page = Math.max(1, Math.min(1000, Math.floor(Number(query.page) || 1)));
  const pageSize = Math.max(1, Math.min(48, Math.floor(Number(query.pageSize) || 8)));
  let rows = filterPatterns(snapshot.plates, query);
  if (query.q?.trim()) {
    const search = parsePlateSearch(query.q);
    rows = rows.filter(p => matchesPlateSearch(p, search));
  }
  const types = selectedPlateTypes(query.type);
  if (query.type) rows = rows.filter(p => types.length
    ? plateTypeOptions.some(t => types.includes(t.value) && p.type.includes(t.pattern))
    : p.type.toLowerCase().includes(query.type!.toLowerCase().trim()));
  if (query.city) rows = rows.filter(p => splitValues(query.city).includes(p.city));
  if (query.digitsCount && /^[1-4]$/.test(query.digitsCount)) rows = rows.filter(p => p.numbers.length === Number(query.digitsCount));
  if (query.featured === 'true') rows = rows.filter(p => p.featured);
  if (query.status) rows = rows.filter(p => p.status === query.status);
  const preset = priceBounds(query.priceRange);
  const min = query.minPrice != null && query.minPrice !== '' ? Number(query.minPrice) : null;
  const max = query.maxPrice != null && query.maxPrice !== '' ? Number(query.maxPrice) : null;
  if (preset || min !== null || max !== null) rows = rows.filter(p => {
    if (p.priceHalalas == null) return false;
    const price = Number(p.priceHalalas) / 100;
    if (min !== null && Number.isFinite(min) && price < min) return false;
    if (max !== null && Number.isFinite(max) && price > max) return false;
    if (preset?.min != null && (preset.exclusive ? price <= preset.min : price < preset.min)) return false;
    if (preset?.max != null && (preset.exclusive ? price >= preset.max : price > preset.max)) return false;
    return true;
  });
  if (query.sort === 'price_asc' || query.sort === 'price_desc') {
    const direction = query.sort === 'price_asc' ? 1 : -1;
    rows = [...rows].sort((a,b) => a.priceHalalas == null ? (b.priceHalalas == null ? 0 : 1) : b.priceHalalas == null ? -1 : direction * (Number(a.priceHalalas) - Number(b.priceHalalas)));
  } else if (query.sort === 'ending') rows = [...rows].sort((a,b) => (a.auction?.endsAt ?? 'z').localeCompare(b.auction?.endsAt ?? 'z'));
  return { ...snapshot, plates: rows.slice((page-1)*pageSize,page*pageSize), total: rows.length, page, pageSize };
}
