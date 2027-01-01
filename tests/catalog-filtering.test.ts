import { describe,it,expect } from 'vitest';
import { filterCatalogSnapshot, filterPatterns, matchesLetterPattern, matchesNumberPattern } from '@/modules/marketplace/catalog-filtering';
import { fallbackPlates } from '@/modules/marketplace/mock-data';
import type { MarketplaceResult } from '@/modules/marketplace/types';

const rows = fallbackPlates.filter(p=>!p.auction);
const snapshot: MarketplaceResult = {configured:true,available:true,source:'database',plates:rows,total:rows.length,page:1,pageSize:48};
describe('complete catalog snapshot',()=>{
  it('filters before pagination, not just the visible page',()=>{
    const target=rows.at(-1)!;
    const result=filterCatalogSnapshot(snapshot,{q:target.numbers,pageSize:1});
    expect(result.total).toBe(rows.filter(p=>p.numbers.includes(target.numbers)).length);
    expect(result.plates).toHaveLength(1);
  });
  it('uses OR across selected cities and exact price preset bounds',()=>{
    const cities=[rows[0].city,rows[1].city];
    expect(filterCatalogSnapshot(snapshot,{city:cities.join(',')}).total).toBe(rows.filter(p=>cities.includes(p.city)).length);
    expect(filterCatalogSnapshot(snapshot,{priceRange:'under_15k'}).total).toBe(rows.filter(p=>Number(p.priceHalalas)<1500000).length);
    expect(filterCatalogSnapshot(snapshot,{minPrice:'100000',maxPrice:'200000'}).total).toBe(rows.filter(p=>Number(p.priceHalalas)>=10000000&&Number(p.priceHalalas)<=20000000).length);
  });
  it('handles real repeated and sequential patterns',()=>{
    expect(matchesLetterPattern(['ب','س','ب'],'2_same')).toBe(true);
    expect(matchesLetterPattern(['ب','ب','ب'],'2_same')).toBe(false);
    expect(matchesNumberPattern('1234','sequence')).toBe(true);
    expect(matchesNumberPattern('4321','sequence')).toBe(true);
    expect(matchesNumberPattern('7337','2_same')).toBe(true);
    expect(matchesNumberPattern('7777','3_same')).toBe(true);
    expect(matchesNumberPattern('9876','all_diff')).toBe(true);
    expect(filterPatterns(rows,{numbersPattern:'4_same'}).every(p=>/^([0-9])\1{3}$/.test(p.numbers))).toBe(true);
  });
});
