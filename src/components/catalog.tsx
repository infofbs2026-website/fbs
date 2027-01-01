import { getSiteSettings } from '@/lib/site-settings';
import { getMarketplace, getReferenceData } from '@/modules/marketplace/service';
import { filterCatalogSnapshot } from '@/modules/marketplace/catalog-filtering';
import type { MarketplaceQuery } from '@/modules/marketplace/types';
import { CatalogContent } from './catalog-content';
export { CatalogSkeleton } from './catalog-content';

export async function Catalog({ query, auctionFilter }: {
  query: Record<string, string | string[] | undefined>;
  auctionFilter?: string;
}) {
  const clean: Record<string, string> = {};
  for (const [k,v] of Object.entries(query)) {
    if (typeof v === 'string') clean[k] = v;
    else if (Array.isArray(v)) clean[k] = v.join(',');
  }
  const input = { ...clean, page: Number(clean.page) || 1, pageSize: Number(clean.pageSize) || 8, auctionStatus: auctionFilter ?? 'DIRECT' } as MarketplaceQuery;
  // A small complete store inventory supports instant search and filters.
  // Large stores and active auctions continue using server pagination.
  const data = async () => {
    if (!auctionFilter) {
      const full = await getMarketplace({ auctionStatus: 'DIRECT', pageSize: 48 });
      if (full.available && full.total === full.plates.length && full.total <= 48) {
        return { result: filterCatalogSnapshot(full, input), snapshot: full };
      }
    }
    return { result: await getMarketplace(input), snapshot: null };
  };
  const [{result,snapshot},refs,settings] = await Promise.all([data(),getReferenceData(),getSiteSettings()]);
  return <CatalogContent key={auctionFilter ?? 'DIRECT'} initialQuery={clean} initialResult={result} initialSnapshot={snapshot} refs={refs} settings={{announcementEnabled:settings.announcementEnabled,announcementText:settings.announcementText,whatsappNumber:settings.whatsappNumber}} auctionFilter={auctionFilter} />;
}
