import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ admin: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createAdminClient: mocks.admin }));
import { getMarketplace } from '@/modules/marketplace/service';

beforeEach(() => vi.clearAllMocks());

describe('marketplace data provenance', () => {
  it('returns no listings when the service is not configured', async () => {
    mocks.admin.mockReturnValue(null);
    const result = await getMarketplace({ auctionStatus: 'LIVE', pageSize: 2 });
    expect(result.available).toBe(false);
    expect(result.plates).toEqual([]);
  });

  it('returns no listings when the database query fails', async () => {
    mocks.admin.mockReturnValue({ from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: null, error: { message: 'failed' } }) }) }) }) });
    const result = await getMarketplace({ auctionStatus: 'LIVE', pageSize: 2 });
    expect(result.available).toBe(false);
    expect(result.plates).toEqual([]);
  });

  it('marks successfully loaded marketplace listings as database data', async () => {
    const row = { id: 'p1', slug: 'p1', letters_ar: ['ق'], letters_en: ['G'], numbers: '1', type: 'خصوصي' };
    const platesQuery = { in: () => platesQuery, order: () => platesQuery, range: async () => ({ data: [row], error: null, count: 1 }) };
    const db = {
      from(table: string) {
        if (table === 'public_plates') return { select: () => platesQuery };
        return { select: (columns: string) => columns === 'plate_id'
          ? { eq: () => ({ limit: async () => ({ data: [{ plate_id: 'p1' }], error: null }) }) }
          : { in: () => ({ order: async () => ({ data: [], error: null }) }) } };
      }
    };
    mocks.admin.mockReturnValue(db);
    const result = await getMarketplace({ auctionStatus: 'LIVE' });
    expect(result.source).toBe('database');
    expect(result.plates[0].id).toBe('p1');
  });
});

describe('database plate search', () => {
  function databaseWithResults(data: Record<string, unknown>[]) {
    const filters: Array<[string, string]> = [];
    const platesQuery = {
      in: () => platesQuery,
      ilike: (field: string, value: string) => { filters.push([field, value]); return platesQuery; },
      or: (value: string) => { filters.push(['or', value]); return platesQuery; },
      order: () => platesQuery,
      range: async () => ({ data, error: null, count: data.length }),
    };
    const db = {
      from(table: string) {
        if (table === 'public_plates') return { select: () => platesQuery };
        return { select: (columns: string) => columns === 'plate_id'
          ? { eq: () => ({ limit: async () => ({ data: [{ plate_id: 'p1' }], error: null }) }) }
          : { in: () => ({ order: async () => ({ data: [], error: null }) }) } };
      },
    };
    mocks.admin.mockReturnValue(db);
    return filters;
  }

  it('filters the plate letters and normalized number in the database', async () => {
    const filters = databaseWithResults([{ id: 'p1', slug: 'p1', letters_ar: ['م', 'ل', 'ك'], letters_en: ['Z', 'L', 'K'], numbers: '5' }]);
    const result = await getMarketplace({ q: 'م ل ك ٥', auctionStatus: 'LIVE' });
    expect(filters).toEqual([['search_text', '%م ل ك%'], ['numbers', '%5%']]);
    expect(result.source).toBe('database');
    expect(result.plates.map((plate) => plate.id)).toEqual(['p1']);
  });

  it('matches Latin letters in their displayed order', async () => {
    const filters = databaseWithResults([]);
    await getMarketplace({ q: 'K L Z 5', auctionStatus: 'LIVE' });
    expect(filters).toEqual([
      ['search_text', '%Z L K%'],
      ['numbers', '%5%'],
    ]);
  });

  it('returns no results instead of substituting demo plates for an unmatched database query', async () => {
    databaseWithResults([]);
    const result = await getMarketplace({ q: 'ص', auctionStatus: 'LIVE' });
    expect(result.source).toBe('database');
    expect(result.plates).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('rejects wildcards rather than turning them into a match-all query', async () => {
    const filters = databaseWithResults([]);
    const result = await getMarketplace({ q: '%', auctionStatus: 'LIVE' });
    expect(filters).toEqual([]);
    expect(result.plates).toEqual([]);
  });
});

describe('plate type checkbox filter', () => {
  it('uses an OR for selected plate categories instead of matching the comma-separated string', async () => {
    const filters: string[] = [];
    const platesQuery = {
      or: (value: string) => { filters.push(value); return platesQuery; },
      order: () => platesQuery,
      range: async () => ({ data: [], error: null, count: 0 }),
    };
    mocks.admin.mockReturnValue({ from: () => ({ select: () => platesQuery }) });
    const result = await getMarketplace({ type: 'خصوصي,نقل' });
    expect(filters).toEqual(['type.ilike.%خصوص%,type.ilike.%نقل%']);
    expect(result.available).toBe(true);
  });
});

describe('saved direct-sale listings', () => {
  it('looks up the specified IDs independently of catalog pagination and excludes unapproved listings', async () => {
    const filters: unknown[][] = [];
    const direct = {
      in: (field: string, values: string[]) => { filters.push([field, values]); return direct; },
      eq: (field: string, value: string) => { filters.push([field, value]); return direct; },
      limit: async () => ({ data: [{ id: 'saved-2' }], error: null }),
    };
    const publicRows = {
      in: (field: string, values: string[]) => { filters.push([field, values]); return publicRows; },
      order: () => publicRows,
      range: async () => ({ data: [{ id: 'saved-2', slug: 'saved-2' }], error: null, count: 1 }),
    };
    mocks.admin.mockReturnValue({ from(table: string) {
      if (table === 'plates') return { select: () => direct };
      if (table === 'public_plates') return { select: () => publicRows };
      return { select: () => ({ in: () => ({ order: async () => ({ data: [], error: null }) }) }) };
    } });
    const result = await getMarketplace({ auctionStatus: 'DIRECT', pageSize: 48 }, ['saved-2', 'stale']);
    expect(result.plates.map(plate => plate.id)).toEqual(['saved-2']);
    expect(filters).toEqual([
      ['sale_mode', ['FIXED_PRICE', 'AUCTION_WITH_BUY_NOW']],
      ['listing_status', 'PUBLISHED'],
      ['verification_status', 'APPROVED'],
      ['id', ['saved-2', 'stale']],
      ['id', ['saved-2']],
    ]);
  });
});

describe('advanced filter query', () => {
  it('applies multi-city, preset price, and patterns before pagination', async () => {
    const calls: unknown[][] = [];
    const candidate = { id: 'valid', slug:'valid', letters_ar:['ب','ب','ب'], letters_en:['B','B','B'], numbers:'7777', price_minor:1000000 };
    const other = { ...candidate, id:'other', numbers:'1234' };
    const q = {
      in:(field:string,value:string[])=>{calls.push([field,value]);return q;},
      lt:(field:string,value:number)=>{calls.push([field,value]);return q;},
      order:()=>q,
      range:async()=>({data:[other,candidate],count:2,error:null}),
    };
    mocks.admin.mockReturnValue({from:(table:string)=>({select:()=>table==='public_plates'?q:{in:()=>({order:async()=>({data:[],error:null})})}})});
    const result = await getMarketplace({city:'الرياض,جدة',priceRange:'under_15k',numbersPattern:'4_same',pageSize:1});
    expect(calls).toContainEqual(['city',['الرياض','جدة']]);
    expect(calls).toContainEqual(['price_minor',1500000]);
    expect(result.total).toBe(1);
    expect(result.plates.map(plate=>plate.id)).toEqual(['valid']);
  });
});
