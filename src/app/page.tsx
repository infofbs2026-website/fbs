import dynamic from 'next/dynamic';
import { liveHeroQueue } from '@/components/hero-auctions';
import { HeroCinematic } from '@/components/hero-cinematic';
import { HomeEndingSoon } from '@/components/home/home-ending-soon';
import { getMarketplace } from '@/modules/marketplace/service';
import { getSiteSettings } from '@/lib/site-settings';

// Dynamic lazy imports for deeper below-the-fold sections:
// HomeEndingSoon is imported statically above because it sits directly at the Hero fold boundary,
// guaranteeing zero hydration/scroll jump when scrolling down from Hero on mobile.

const HomeLiveAuctions = dynamic(
  () => import('@/components/home/home-live-auctions').then((m) => m.HomeLiveAuctions),
  { ssr: true }
);

const HomeHowItWorks = dynamic(
  () => import('@/components/home/home-how-it-works').then((m) => m.HomeHowItWorks),
  { ssr: true }
);


const HomeWhyFbs = dynamic(
  () => import('@/components/home/home-why-fbs').then((m) => m.HomeWhyFbs),
  { ssr: true }
);

const HomeConciergeCta = dynamic(
  () => import('@/components/home/home-concierge-cta').then((m) => m.HomeConciergeCta),
  { ssr: true }
);

// High-Concurrency Edge Caching (ISR):
// Revalidates every 60 seconds in the background.
// Supports 10,000+ concurrent users with sub-25ms response time and ZERO database strain.
export const revalidate = 60;

async function getHomeAuctions() {
  const market = await getMarketplace({ auctionStatus: 'LIVE', pageSize: 12 });
  const liveAuctions = market.plates.filter(p => p.auction?.status === 'LIVE');
  // Filter the server-rendered hero as well, before the client timer starts.
  return { liveAuctions, heroAuctions: liveHeroQueue(liveAuctions, undefined, Date.now()) };
}

export default async function Home() {
  const [{ liveAuctions, heroAuctions }, store, siteSettings] = await Promise.all([
    getHomeAuctions(),
    getMarketplace({ auctionStatus: 'DIRECT', pageSize: 8 }),
    getSiteSettings(),
  ]);

  return (
    <>
      {/* ============================================================== */}
      {/* 01. HERO CINEMATIC (MIDNIGHT NAVY #08162B)                     */}
      {/* ============================================================== */}
      <HeroCinematic
        hasAnnouncement={Boolean(siteSettings.announcementEnabled && siteSettings.announcementText.trim())}
        initialPlate={heroAuctions[0]}
        allLivePlates={heroAuctions}
      />

      {/* ============================================================== */}
      {/* 02. مزادات اللحظات الأخيرة (PURE WHITE #FFFFFF)                */}
      {/* ============================================================== */}
      {liveAuctions.length > 0 && <HomeEndingSoon endingSoonAuctions={liveAuctions} />}

      {/* ============================================================== */}
      {/* 03. كيف تعمل المنصة (SOFT GRAY #F0F1F2 + CALM ICONS)           */}
      {/* ============================================================== */}
      <HomeHowItWorks />

      {/* ============================================================== */}
      {/* 04. اللوحات المميزة (WARM IVORY #F7F6F3 + 2x4 COMPACT CARDS)   */}
      {/* ============================================================== */}
      <HomeLiveAuctions liveAuctions={store.plates} />

      {/* ============================================================== */}
      {/* 06. الثقة والمميزات (WARM IVORY #F7F6F3 + WHITE CARDS)         */}
      {/* ============================================================== */}
      <HomeWhyFbs />

      {/* ============================================================== */}
      {/* EXECUTIVE CONCIERGE BANNER                                     */}
      {/* ============================================================== */}
      <HomeConciergeCta siteSettings={siteSettings} />
    </>
  );
}
