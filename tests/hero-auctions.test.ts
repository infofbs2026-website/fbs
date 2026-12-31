import { describe, expect, it } from 'vitest';
import { applyHeroSnapshot, liveHeroQueue, pastHeroQueue } from '@/components/hero-auctions';
import { fallbackPlates } from '@/modules/marketplace/mock-data';
import type { MarketplacePlate } from '@/modules/marketplace/types';
import type { AuctionSnapshot } from '@/modules/realtime/types';

const now = Date.parse('2026-12-31T10:00:00Z');
const at = (seconds: number) => new Date(now + seconds * 1000).toISOString();

function plate(id: string, end: number, status = 'LIVE'): MarketplacePlate {
  const sample = fallbackPlates[0];
  return {
    ...sample, id,
    auction: { ...sample.auction!, plateId: id, id, status, version: '1', startsAt: at(-90), endsAt: at(end) },
  };
}

const plates = [plate('a', 2), plate('b', 10), plate('c', 20)];
const snapshot: AuctionSnapshot = {
  auctionId: 'b', status: 'LIVE', currentBid: '90000', minimumNextBid: '91000',
  sequence: 3, version: 2, bidCount: 3, serverTime: at(9), effectiveEndAt: at(35),
  startAt: at(-90), highestBidderMasked: null, termsVersion: null,
};

describe('hero auction carousel', () => {
  it('shows unique live listings only, skipping stale, cancelled and invalid entries', () => {
    const inventory = [
      plate('past', -10), plate('paused', 10, 'PAUSED'), plate('cancelled', 20, 'CANCELLED'),
      { ...plates[0], auction: null }, { ...plates[0], auction: { ...plates[0].auction!, endsAt: '' } },
      ...plates, plates[2],
    ];
    expect(liveHeroQueue(inventory, undefined, now).map(p => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('advances at the exact end time and preserves the displayed item when an earlier one expires', () => {
    expect(liveHeroQueue(plates, 'a', now + 1999)[0].id).toBe('a');
    expect(liveHeroQueue(plates, 'a', now + 2000).map(p => p.id)).toEqual(['b', 'c']);
    expect(liveHeroQueue(plates, 'c', now + 2000).map(p => p.id)).toEqual(['c', 'b']);
  });

  it('wraps to a remaining auction and switches to read-only slides when the last one closes', () => {
    const order = [plates[1], plates[2], plates[0]];
    expect(liveHeroQueue(order, 'a', now + 2000)[0].id).toBe('b');
    expect(liveHeroQueue(order, 'a', now + 10000).map(p => p.id)).toEqual(['c']);
    expect(liveHeroQueue(order, 'c', now + 20000)).toEqual([]);
    expect(pastHeroQueue(order, 'c', now + 20000).map(p => p.id)).toEqual(['c', 'a', 'b']);
  });

  it('skips cancelled, paused, invalid, duplicate and still active entries in history', () => {
    const history = [
      plate('past', -10), plate('past', -5), plate('closed', 1, 'ENDED'),
      plate('cancelled', -10, 'CANCELLED'), plate('paused', -10, 'PAUSED'),
      { ...plates[0], auction: { ...plates[0].auction!, endsAt: '' } }, ...plates,
    ];
    expect(pastHeroQueue(history, undefined, now).map(p => p.id)).toEqual(['past', 'closed']);
  });

  it('keeps the extended deadline and price across slides and ignores stale snapshots', () => {
    const updated = applyHeroSnapshot(plates, snapshot);
    const stale = applyHeroSnapshot(updated, { ...snapshot, version: 1, effectiveEndAt: at(10) });
    expect(liveHeroQueue(stale, 'c', now + 21000)[0].auction).toMatchObject({
      id: 'b', endsAt: at(35), currentPriceHalalas: '90000', bidCount: 3,
    });
    expect(updated[0]).toBe(plates[0]);
  });

  it('honors a server close before the displayed deadline', () => {
    const closed = applyHeroSnapshot(plates, { ...snapshot, status: 'ENDED' });
    expect(liveHeroQueue(closed, 'b', now).map(p => p.id)).toEqual(['c', 'a']);
  });
});
