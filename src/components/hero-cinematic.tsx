'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pause, Play } from 'lucide-react';
import { FloatingSiteActions } from './floating-site-actions';
import { HeroAuctionCard } from '@/components/hero-auction-card';
import type { MarketplacePlate } from '@/modules/marketplace/types';

interface HeroCinematicProps {
  whatsappNumber?: string;
  initialPlate?: MarketplacePlate;
  hasAnnouncement?: boolean;
  allLivePlates: MarketplacePlate[];
  pastAuctions: MarketplacePlate[];
  asOf: number;
}

export function HeroCinematic({ initialPlate, allLivePlates, pastAuctions, asOf, hasAnnouncement, whatsappNumber }: HeroCinematicProps) {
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

  const [playing, setPlaying] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const userPaused = useRef(false);
  const [outOfView, setOutOfView] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = true;
    const sync = () => {
      setOutOfView(!inView || document.hidden);
      if (motion.matches) skipToRevealed();
      if (motion.matches || !inView || document.hidden || userPaused.current) {
        video.pause();
        return;
      }
      video.muted = true;
      video.playbackRate = 1.15;
      void video.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [skipToRevealed]);

  // Choreographed Staggered Timers - Snappy, silky entrance without empty pauses
  useEffect(() => {
    if ((window as { __fbsHeroRevealed?: boolean }).__fbsHeroRevealed ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      skipToRevealed();
      return;
    }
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

  const exploreAuctionsLink = (
    <Link
      href="/auctions"
      className="pf-control group btn btn-gold h-12 min-h-[44px] w-full gap-3 px-4 text-[14px] lg:px-6 font-bold"
    >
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
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={() => setVideoReady(true)}
            loop
            muted
            preload="none"
            poster="/videos/fbs-hero-poster.webp"
            style={{ objectFit: 'cover', objectPosition: 'center' }}
            className="hero-video-cover pointer-events-none select-none scale-[1.01] opacity-100"
          >
            <source src="/videos/fbs-hero-realistic-no-text.webm" type="video/webm" />
            <source src="/videos/fbs-hero-realistic-no-text.mp4" type="video/mp4" />
          </video>
          <div
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,12,26,.68),rgba(4,12,26,.45)_50%,rgba(4,12,26,.18))] lg:bg-[linear-gradient(270deg,rgba(4,12,26,.78),rgba(4,12,26,.48)_38%,rgba(4,12,26,.1)_75%)]"
            aria-hidden="true"
          />
        </div>

        <div className="hero-grid-layout relative z-10">
          <div id="hero-content-column" className="w-full min-w-0 text-center lg:text-start">
            <h1 className="pf-type-h1 font-bold leading-[1.25] tracking-tight text-white drop-shadow-md">
              لوحتك الاستثنائية
              <br />
              <span>تبدأ من هنا</span>
            </h1>
            <p
              className={`mt-4 text-balance text-[16px] leading-[1.65] text-slate-100 drop-shadow-[0_1px_4px_#000] fbs-intro-part ${stage >= 2
                ? 'opacity-100 translate-y-0'
                : 'opacity-90 translate-y-2'
              }`}
            >
              اكتشف أندر لوحات المركبات في المملكة عبر المزادات المباشرة
            </p>

            <div
              className={`pf-actions mx-auto mt-6 flex w-full items-center gap-2 fbs-intro-part lg:mx-0 lg:w-fit ${stage >= 3
                ? 'opacity-100 translate-y-0'
                : 'opacity-90 translate-y-2'
              }`}
            >
              {exploreAuctionsLink}
            </div>
          </div>

          <div
            className={`hero-live-slot relative w-full min-w-0 fbs-intro-part empty:hidden ${stage >= 4
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-90 translate-y-2'
            }`}
          >
            <HeroAuctionCard
              key={allLivePlates.map(p => `${p.auction?.id}:${p.auction?.version}:${p.auction?.endsAt}`).join(',')}
              outOfView={outOfView}
              initialPlate={initialPlate}
              allLivePlates={allLivePlates}
              pastAuctions={pastAuctions}
              asOf={asOf}
              mobileAction={exploreAuctionsLink}
            />
          </div>
        </div>
        {videoReady && (
          <button
            type="button"
            className="absolute bottom-2 left-1/2 z-10 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-white/50 bg-navy/60 hover:bg-navy"
            aria-label={playing ? 'إيقاف فيديو الخلفية' : 'تشغيل فيديو الخلفية'}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              userPaused.current = !video.paused;
              if (video.paused) void video.play().catch(() => {});
              else video.pause();
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
        {whatsappNumber !== undefined && (
          <FloatingSiteActions placement="home" whatsappNumber={whatsappNumber} />
        )}
      </section>
    </div>
  );
}
