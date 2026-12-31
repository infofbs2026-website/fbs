'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Gavel, ArrowLeft } from 'lucide-react';
import { HeroAuctionCard } from '@/components/hero-auction-card';
import type { MarketplacePlate } from '@/modules/marketplace/types';

interface HeroCinematicProps {
  initialPlate?: MarketplacePlate;
  hasAnnouncement?: boolean;
  allLivePlates: MarketplacePlate[];
  pastAuctions: MarketplacePlate[];
  asOf: number;
}

export function HeroCinematic({ initialPlate, allLivePlates, pastAuctions, asOf, hasAnnouncement }: HeroCinematicProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Keep the header reveal, description, actions and carousel in sync.
  const [stage, setStage] = useState(0);
  const revealedRef = useRef(false);

  // Instantly reveal all elements once (for Skip or Scroll) without firing repeatedly on scroll
  const skipToRevealed = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setStage(4);
    if (typeof window !== 'undefined') {
      (window as unknown as { __fbsHeroRevealed: boolean }).__fbsHeroRevealed = true;
      window.dispatchEvent(new CustomEvent('fbs-hero-revealed'));
    }
  }, []);

  // Ensure continuous background video playback at an energetic, dynamic speed
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.playbackRate = 1.15;
      video.play().catch(() => { });
    }
  }, []);

  // Choreographed Staggered Timers - Snappy, silky entrance without empty pauses
  useEffect(() => {
    const t1 = setTimeout(() => {
      setStage((prev) => (prev < 1 ? 1 : prev));
      if (typeof window !== 'undefined') {
        (window as unknown as { __fbsHeroRevealed: boolean }).__fbsHeroRevealed = true;
        window.dispatchEvent(new CustomEvent('fbs-hero-revealed'));
      }
    }, 120);

    const t2 = setTimeout(() => {
      setStage((prev) => (prev < 2 ? 2 : prev));
    }, 260);

    const t3 = setTimeout(() => {
      setStage((prev) => (prev < 3 ? 3 : prev));
    }, 420);

    const t4 = setTimeout(() => {
      revealedRef.current = true;
      setStage(4);
    }, 580);

    // Instant reveal on user scroll (removes itself immediately once triggered)
    const handleScroll = () => {
      if (window.scrollY > 20) {
        skipToRevealed();
        window.removeEventListener('scroll', handleScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [skipToRevealed]);

  const isFullyRevealed = stage >= 4;
  const exploreAuctionsLink = (
    <Link
      href="/auctions"
      className="pf-control group btn btn-gold h-12 min-h-[44px] w-full gap-2 px-4 text-[14px] font-bold"
    >
      <Gavel size={16} className="shrink-0 transition-transform group-hover:-rotate-12" />
      <span>استكشف المزادات<span className="hero-live-word"> الحية</span></span>
      <ArrowLeft size={16} className="shrink-0 transition-transform group-hover:-translate-x-1" />
    </Link>
  );

  return (
    <div className="relative w-full bg-[#08162B] overflow-hidden [overflow-anchor:none]">
      {/* ============================================================== */}
      {/* 1. HERO SECTION: FULL-BLEED CINEMATIC 1080p BACKGROUND VIDEO    */}
      {/* ============================================================== */}
      <section
        data-announcement={hasAnnouncement || undefined}
        className="fbs-home-hero relative flex w-full flex-col items-center justify-center overflow-hidden bg-[#08162B] text-white"
      >

        {/* Background Video Layer: 100% crisp with ultra-subtle clarity tint */}
        <div
          className="absolute inset-0 z-0 overflow-hidden bg-[#08162B] bg-cover bg-center select-none pointer-events-none"
          style={{ backgroundImage: 'url(/videos/fbs-hero-poster.webp)' }}
        >
          <video
            ref={videoRef}
            playsInline
            autoPlay
            loop
            muted
            preload="metadata"
            poster="/videos/fbs-hero-poster.webp"
            style={{ objectFit: 'cover', objectPosition: 'center' }}
            className="hero-video-cover pointer-events-none select-none scale-[1.01] opacity-100"
          >
            <source src="/videos/fbs-hero-realistic-no-text.webm" type="video/webm" />
            <source src="/videos/fbs-hero-realistic-no-text.mp4" type="video/mp4" />
          </video>
          {/* Subtle Atmospheric Overlay: Softens background highlights without dulling the 100% video vibrancy */}
          <div
            className="absolute inset-0 pointer-events-none select-none bg-gradient-to-b from-[#060e1e]/50 via-[#050b18]/35 to-[#060e1e]/65 bg-[radial-gradient(ellipse_at_right,rgba(4,8,17,0.42),transparent_70%)]"
            aria-hidden="true"
          />
        </div>

        {/* ============================================================== */}
        {/* 2. CINEMATIC INTRO TIMELINE                                    */}
        {/* ============================================================== */}
        {!isFullyRevealed && (
          <div className="fixed top-0 inset-x-0 h-[2.5px] bg-black/30 z-[60] pointer-events-none">
            <div
              className="h-full bg-gradient-to-r from-gold via-gold-light to-gold shadow-[0_0_12px_#d9b87f]"
              style={{
                animation: 'introProgress 600ms linear forwards'
              }}
            />
          </div>
        )}

        <div className="hero-grid-layout relative z-10">
          <div id="hero-content-column" className="w-full min-w-0 text-center lg:text-start">
            <h1 className="text-[clamp(40px,3.6vw,56px)] font-bold leading-[1.25] tracking-tight text-white drop-shadow-md">
              لوحتك الاستثنائية
              <br />
              <span>تبدأ من هنا</span>
            </h1>
            <p
              className={`mt-4 text-balance text-[16px] leading-[1.65] text-slate-100 drop-shadow-[0_1px_4px_#000] transition-all duration-700 ease-out ${stage >= 2
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-6 pointer-events-none'
              }`}
            >
              اكتشف أندر لوحات المركبات في المملكة عبر المزادات المباشرة
            </p>

            <div
              className={`pf-actions mx-auto mt-6 flex w-full items-center gap-2 transition-all duration-700 ease-out lg:mx-0 ${stage >= 3
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-6 pointer-events-none'
              }`}
            >
              {exploreAuctionsLink}
            </div>
          </div>

          <div
            className={`hero-live-slot relative w-full min-w-0 transition-all duration-700 ease-out empty:hidden ${stage >= 4
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-4 scale-98 pointer-events-none'
            }`}
          >
            <HeroAuctionCard
              key={allLivePlates.map(p => `${p.auction?.id}:${p.auction?.version}:${p.auction?.endsAt}`).join(',')}
              initialPlate={initialPlate}
              allLivePlates={allLivePlates}
              pastAuctions={pastAuctions}
              asOf={asOf}
              mobileAction={exploreAuctionsLink}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
