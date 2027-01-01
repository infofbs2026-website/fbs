import type { MarketplacePlate } from './types';

export const STORE_WISHLIST_KEY = 'fbs_store_wishlist';
export const STORE_CART_KEY = 'fbs_store_cart';
export const STORE_UPDATE_EVENT = 'fbs_store_updated';

export function parseSavedIds(value: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))] : [];
  } catch {
    return [];
  }
}

export function savedPlates(ids: string[], rows: MarketplacePlate[]) {
  const byId = new Map(rows.map(row => [row.id, row]));
  return ids.flatMap(id => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

// Public listing identifiers only. Never pass arbitrary input into a PostgREST filter.
export const isSavedPlateId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
