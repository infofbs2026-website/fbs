import type { MarketplaceAuction, MarketplacePlate } from '@/modules/marketplace/types';
import type { AuctionSnapshot } from '@/modules/realtime/types';

export type HeroPlate = MarketplacePlate & { auction: MarketplaceAuction };

// Keep the current auction first as other cards expire. If it expires too,
// the next live auction in the original circular order takes its place.
function orderedHeroQueue(
  plates: MarketplacePlate[],
  currentId: string | undefined,
  now: number | null,
  past: boolean,
) {
  const start = Math.max(0, plates.findIndex(p => p.auction?.id === currentId));
  const queue: HeroPlate[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < plates.length; i++) {
    const plate = plates[(start + i) % plates.length];
    const auction = plate.auction;
    if (!auction?.id || seen.has(plate.id)) continue;
    const end = Date.parse(auction.endsAt);
    if (!Number.isFinite(end)) continue;
    const elapsed = now !== null && end <= now;
    const live = auction.status === 'LIVE' && !elapsed;
    const closed = ['ENDED', 'COMPLETED', 'RESERVE_NOT_MET'].includes(auction.status)
      || (auction.status === 'LIVE' && elapsed);
    if (past ? !closed : !live) continue;
    seen.add(plate.id);
    queue.push({ ...plate, auction });
  }
  return queue;
}

export function liveHeroQueue(plates: MarketplacePlate[], currentId: string | undefined, now: number | null) {
  return orderedHeroQueue(plates, currentId, now, false);
}

// Read-only history is kept separate from bidding, timers and live snapshots.
export function pastHeroQueue(plates: MarketplacePlate[], currentId: string | undefined, now: number) {
  return orderedHeroQueue(plates, currentId, now, true);
}

export function applyHeroSnapshot(plates: MarketplacePlate[], snapshot: AuctionSnapshot) {
  return plates.map(plate => {
    const auction = plate.auction;
    if (!auction || auction.id !== snapshot.auctionId || Number(auction.version) > snapshot.version) return plate;
    return {
      ...plate,
      auction: {
        ...auction,
        status: snapshot.status ?? auction.status,
        endsAt: Number.isFinite(Date.parse(snapshot.effectiveEndAt)) ? snapshot.effectiveEndAt : auction.endsAt,
        currentPriceHalalas: snapshot.currentBid ?? auction.currentPriceHalalas,
        bidCount: snapshot.bidCount ?? auction.bidCount,
        version: String(snapshot.version ?? auction.version),
      },
    };
  });
}
