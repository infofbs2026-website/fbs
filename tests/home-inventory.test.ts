import { describe, expect, it, vi } from 'vitest';
const market = vi.hoisted(() => vi.fn());
vi.mock('@/modules/marketplace/service', () => ({ getMarketplace: market }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
import { renderToStaticMarkup } from 'react-dom/server';
import { fallbackPlates } from '@/modules/marketplace/mock-data';
import Home from '@/app/page';
import { HomeLiveAuctions } from '@/components/home/home-live-auctions';
import { PlateCard } from '@/components/ui';

describe('home inventory', () => {
  it('keeps store actions and the plain plate type together in one header', () => {
    const plate = fallbackPlates.find(p => !p.auction)!;
    const html = renderToStaticMarkup(PlateCard({ plate, mode: 'store', isFavorite: true, isInCart: true }));
    expect(html).toContain('data-plate-card-header="store"');
    expect(html).toContain('fbs-plate-type');
    const header = html.slice(html.indexOf('data-plate-card-header="store"'), html.indexOf('data-pf-proportional="saudi-plate"'));
    expect(header.match(/data-card-action=/g)).toHaveLength(3);
    expect(header).toContain('aria-pressed="true"');
    expect(header).toContain('fbs-card-action-icon');
  });

  it('shows a separate sharing action without a city label in a direct-sale home card', () => {
    const plate = { ...fallbackPlates.find(p => !p.auction)!, city: 'مدينة اختبار لا تعرض' };
    const html = renderToStaticMarkup(HomeLiveAuctions({ liveAuctions: [plate] })!);
    expect(html).not.toContain(plate.city);
    expect(html).toContain('مشاركة رابط اللوحة');
    expect(html).toContain('data-fbs-home-plate');
    expect(html).toContain(`href="/plates/${plate.slug}"`);
    const productLink = html.match(new RegExp('<a[^>]*href="/plates/' + plate.slug + '"[^>]*>.*?</a>'));
    expect(productLink?.[0]).not.toContain('<button');
  });

  it('uses direct-sale listings for the store section and live auctions for the hero', async () => {
    market.mockImplementation(async ({ auctionStatus }: { auctionStatus: string }) => ({
      plates: auctionStatus === 'LIVE' ? [
        { id: 'expired', auction: { id: 'old', status: 'LIVE', endsAt: new Date(Date.now() - 5000).toISOString() } },
        { id: 'auction', auction: { id: 'new', status: 'LIVE', endsAt: new Date(Date.now() + 60000).toISOString() } },
      ] : [{ id: 'store', auction: null }]
    }));
    const result = await Home();
    const children = result.props.children as Array<{ props?: Record<string, unknown> } | null>;
    const hero = children.find(child => child?.props && 'initialPlate' in child.props);
    const store = children.find(child => child?.props && 'liveAuctions' in child.props);
    expect((hero?.props?.initialPlate as {id:string}).id).toBe('auction');
    expect(hero?.props?.allLivePlates).toHaveLength(1);
    const rail = children.find(child => child?.props && 'endingSoonAuctions' in child.props);
    expect(rail?.props?.endingSoonAuctions).toEqual(hero?.props?.allLivePlates);
    expect((store?.props?.liveAuctions as Array<{id:string}>).map(plate => plate.id)).toEqual(['store']);
  });

  it('prioritizes the active auction and links to its own room in a mixed inventory', async () => {
    const room = '01234567-89ab-4def-8123-456789abcdef';
    const mixed = fallbackPlates.slice(0, 2).map((plate, i) => ({
      ...plate, auction: { ...plate.auction!, id: i ? room : 'old', status: 'LIVE',
        endsAt: new Date(Date.now() + (i ? 60000 : -60000)).toISOString() },
    }));
    market.mockImplementation(async ({ auctionStatus }: { auctionStatus: string }) => ({
      available: true, plates: auctionStatus === 'LIVE' ? mixed : [],
    }));
    const result = await Home();
    const html = renderToStaticMarkup(result.props.children[0]);
    expect(html).toContain('دخول المزاد');
    expect(html).toContain('role="timer"');
    expect(html).toContain(`href="/auction-room/${room}"`);
    expect(html).not.toContain('مزاد منتهٍ');
  });

  it('renders the carousel and details instead of bidding when every deadline has elapsed', async () => {
    const expired = fallbackPlates.slice(0, 2).map(plate => ({
      ...plate, auction: { ...plate.auction!, status: 'LIVE', endsAt: '2025-01-01T00:00:00Z' },
    }));
    market.mockImplementation(async ({ auctionStatus }: { auctionStatus: string }) => ({
      available: true, plates: auctionStatus === 'LIVE' ? expired : [],
    }));
    const result = await Home();
    const html = renderToStaticMarkup(result.props.children[0]);
    expect(result.props.children.some((child: { props?: Record<string, unknown> } | null) =>
      child?.props && 'endingSoonAuctions' in child.props
    )).toBe(false);
    const card = html.slice(html.indexOf('id="hero-auction-card"'));
    expect(html).toContain('id="hero-auction-card"');
    expect(card).toContain('مزاد منتهٍ');
    expect(card).toContain('data-hero-plate-stage');
    expect(card).toContain('data-hero-plate-state="active"');
    expect(card).toContain('data-hero-plate-state="standby" aria-hidden="true"');
    expect(card).not.toContain('animate-plate-switch');

    expect(card).toContain('عدد المزايدات');
    expect(card).toContain('المزاد التالي');
    expect(card).toContain('إيقاف عرض المزادات');
    expect(card).toContain('تفاصيل المزاد');
    expect(card).toContain('href="/plates/fbs-1"');
    expect(card).toContain('href="/auctions"');
    expect(card).not.toContain('دخول المزاد');
    expect(card).not.toContain('role="timer"');
    expect(card).not.toContain('/auction-room/');
  });

  it('keeps the card after listings have moved to completed, and even when history is empty', async () => {
    const sample = fallbackPlates[0];
    const completed = { ...sample, auction: { ...sample.auction!, status: 'COMPLETED' } };
    for (const plates of [[completed], []]) {
      market.mockImplementation(async ({ auctionStatus }: { auctionStatus: string }) => ({
        available: true, plates: auctionStatus === 'COMPLETED' ? plates : [],
      }));
      const result = await Home();
      const html = renderToStaticMarkup(result.props.children[0]);
      expect(html).toContain('id="hero-auction-card"');
      expect(html).toContain(plates.length ? 'تفاصيل المزاد' : 'لا توجد مزادات متاحة');
      expect(html).not.toContain('دخول المزاد');
    }
  });
});
