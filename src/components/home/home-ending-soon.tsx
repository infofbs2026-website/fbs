'use client';

import React, { useRef, useState, useEffect, useMemo, useCallback, memo } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { FbsStageWatermark, PlateVisualizer } from '@/components/ui';
import { SarSymbol } from '@/components/sar-symbol';
import { SharePlateButton } from '@/components/share-plate-button';
import type { MarketplacePlate } from '@/modules/marketplace/types';
import { liveHeroQueue } from '@/components/hero-auctions';

interface HomeEndingSoonProps {
  endingSoonAuctions: MarketplacePlate[];
}

function formatSar(halalas?: string | number | null) {
  if (!halalas) return '0';
  const num = Math.round(Number(halalas) / 100);
  return num.toLocaleString('en-US');
}

function EndingSoonCountdown({ endsAt, now }: { endsAt?: string; now: number | null }) {
  const valid = Boolean(endsAt && now !== null && Number.isFinite(Date.parse(endsAt)));
  const totalSeconds = valid && endsAt && now !== null ? Math.max(0, Math.floor((Date.parse(endsAt) - now) / 1000)) : null;

  const days = totalSeconds === null ? '—' : String(Math.floor(totalSeconds / 86400)).padStart(2, '0');
  const hours = totalSeconds === null ? '—' : String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, '0');
  const minutes = totalSeconds === null ? '—' : String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = totalSeconds === null ? '—' : String(totalSeconds % 60).padStart(2, '0');

  const units = [
    { key: 'days', label: 'يوم', value: days },
    { key: 'hours', label: 'ساعة', value: hours },
    { key: 'minutes', label: 'دقيقة', value: minutes },
    { key: 'seconds', label: 'ثانية', value: seconds }
  ];

  return (
    <div className="grid grid-cols-4 w-full" dir="ltr">
      {units.map((unit, idx) => (
        <div
          key={unit.key}
          className={`relative flex flex-col items-center justify-center py-0.5 px-0.5 ${
            idx < units.length - 1
              ? "after:content-[''] after:absolute after:inset-y-[10%] after:end-0 after:w-px after:bg-gradient-to-b after:from-transparent after:via-[#14243C]/35 after:to-transparent after:shadow-[1px_0_0_#ffffff]"
              : ''
          }`}
        >
          <span className="text-xs text-ink-soft mb-1">
            {unit.label}
          </span>
          <span className="font-norwester font-bold text-base text-[#08162B] tabular-nums leading-none tracking-tight" dir="ltr">
            {unit.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Keeps horizontal track offset strictly wrapped inside (-2 * setWidth, -setWidth].
 * With 3 identical sets [0..W), [W..2W), [2W..3W), Set 0 is always buffered on the left
 * and Set 2 is always buffered on the right — making empty gaps mathematically impossible
 * whether swiping right or left indefinitely.
 */
function wrapTrackOffset(x: number, setWidth: number): number {
  if (setWidth <= 0) return 0;
  const rel = (x + setWidth) % setWidth;
  const normalized = rel > 0 ? rel - setWidth : rel;
  return normalized - setWidth;
}

// The plate artwork is independent of the ticking clock.
const RailPlate = memo(PlateVisualizer);

const EndingSoonCard = memo(function EndingSoonCard({
  plate, cardRef, duplicate, now
}: {
  plate: MarketplacePlate;
  cardRef?: React.Ref<HTMLElement>;
  duplicate: boolean;
  now: number | null;
}) {
  const auction = plate.auction;
  if (!auction) return null;
  return (
    <article
      ref={cardRef}
      dir="rtl"
      className="w-[var(--rail-width)] shrink-0 rounded-xl border border-line bg-white p-3 transition-colors hover:border-bronze"
    >
      <div className="flex flex-wrap items-center justify-between gap-1 text-sm text-ink-soft">
        <span>{auction.bidCount.toLocaleString('en-US')} مزايدة</span>
        <SharePlateButton slug={plate.slug} plateLabel={`${plate.lettersAr.join(' ')} ${plate.numbers}`} size="md" tabIndex={duplicate ? -1 : 0} className="fbs-home-share" />
      </div>
      <div className="fbs-plate-stage">
        <FbsStageWatermark />
        <RailPlate lettersAr={plate.lettersAr} lettersEn={plate.lettersEn} numbers={plate.numbers}
          plateType={plate.type} compact className="relative z-10" />
      </div>
      <EndingSoonCountdown endsAt={auction.endsAt} now={now} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div>
          <span className="text-xs text-ink-soft">{auction.bidCount ? 'أعلى مزايدة' : 'سعر البداية'}</span>
          <div className="flex items-center gap-1 font-norwester text-lg">
            <bdi dir="ltr">{formatSar(auction.currentPriceHalalas)}</bdi>
            <SarSymbol ariaHidden={false} className="size-4 text-bronze" />
          </div>
        </div>
        <Link href={`/plates/${plate.slug}`} tabIndex={duplicate ? -1 : 0} draggable={false}
          className="btn btn-navy px-3 sm:px-3">
          دخول المزاد
          <span className="sr-only"> للوحة {plate.lettersAr.join(' ')} {plate.numbers}</span>
        </Link>
      </div>
    </article>
  );
});

export function HomeEndingSoon({ endingSoonAuctions }: HomeEndingSoonProps) {
  // One clock for the entire rail, including its two off-screen buffers.
  const [now, setNow] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const sorted = useMemo(() => liveHeroQueue(endingSoonAuctions, undefined, null)
    .sort((a, b) => Date.parse(a.auction.endsAt) - Date.parse(b.auction.endsAt)), [endingSoonAuctions]);
  const baseItems = sorted.filter(plate => now === null || Date.parse(plate.auction.endsAt) > now);
  const trackItems = baseItems.length > 1 ? [...baseItems, ...baseItems, ...baseItems] : baseItems;
  useEffect(() => {
    if (!baseItems.length) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [baseItems.length]);

  // Refs for zero-re-render 60fps infinite bidirectional track physics
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstSetStartRef = useRef<HTMLElement | null>(null);
  const secondSetStartRef = useRef<HTMLElement | null>(null);

  const setWidthRef = useRef<number>(0);
  const cardStrideRef = useRef<number>(290);
  const offsetRef = useRef<number>(0);
  const initializedRef = useRef<boolean>(false);

  const velocityRef = useRef<number>(0); // px/sec momentum after swipe release
  const pendingNudgeRef = useRef<number>(0); // px queued from Prev / Next buttons
  const autoRampRef = useRef<number>(1);
  const pauseAutoUntilRef = useRef<number>(0);
  const isHoveredRef = useRef<boolean>(false);
  const [inView, setInView] = useState(false);
  const reducedMotionRef = useRef<boolean>(false);
  const suppressClickUntilRef = useRef<number>(0);

  const dragRef = useRef<{
    active: boolean;
    axis: 'none' | 'x' | 'y';
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    vxPxPerMs: number;
    movedPx: number;
  }>({
    active: false,
    axis: 'none',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    vxPxPerMs: 0,
    movedPx: 0
  });

  const applyTransform = useCallback(() => {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
    }
  }, []);

  const measureTrack = useCallback(() => {
    const firstEl = firstSetStartRef.current;
    const secondEl = secondSetStartRef.current;
    if (!firstEl || !secondEl || baseItems.length === 0) return;

    const measuredWidth = secondEl.offsetLeft - firstEl.offsetLeft;
    if (measuredWidth <= 0) return;

    const prevWidth = setWidthRef.current;
    setWidthRef.current = measuredWidth;
    cardStrideRef.current = measuredWidth / baseItems.length;

    if (!initializedRef.current) {
      offsetRef.current = -measuredWidth;
      initializedRef.current = true;
    } else if (prevWidth > 0 && Math.abs(measuredWidth - prevWidth) > 0.5) {
      const progress = (offsetRef.current + prevWidth) / prevWidth;
      offsetRef.current = wrapTrackOffset(-measuredWidth + progress * measuredWidth, measuredWidth);
    } else {
      offsetRef.current = wrapTrackOffset(offsetRef.current, measuredWidth);
    }

    applyTransform();
  }, [applyTransform, baseItems.length]);

  const nudge = useCallback((direction: 'next' | 'prev') => {
    const fallbackStep = typeof window !== 'undefined' && window.innerWidth < 640 ? 218 : 232;
    const step = cardStrideRef.current > 0 ? cardStrideRef.current : fallbackStep;
    velocityRef.current = 0;
    const delta = direction === 'next' ? step : -step;
    if (reducedMotionRef.current) {
      offsetRef.current = wrapTrackOffset(offsetRef.current + delta, setWidthRef.current);
      applyTransform();
      return;
    }
    pendingNudgeRef.current += delta;
    pauseAutoUntilRef.current = performance.now() + 2400;
  }, [applyTransform]);

  // Measure track geometry & keep synced via ResizeObserver + IntersectionObserver
  useEffect(() => {
    if (trackItems.length < 2) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => { reducedMotionRef.current = motion.matches; };
    syncMotion();
    motion.addEventListener('change', syncMotion);
    measureTrack();

    let resizeObserver: ResizeObserver | null = null;
    if ('ResizeObserver' in window && trackRef.current) {
      resizeObserver = new ResizeObserver(() => {
        measureTrack();
      });
      resizeObserver.observe(trackRef.current);
    }
    window.addEventListener('resize', measureTrack, { passive: true });

    let intersectionObserver: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window && viewportRef.current) {
      intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          setInView(entry.isIntersecting);
        },
        { rootMargin: '0px' }
      );
      intersectionObserver.observe(viewportRef.current);
    }

    return () => {
      motion.removeEventListener('change', syncMotion);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('resize', measureTrack);
    };
  }, [measureTrack, trackItems.length]);

  // Native Touch & Mouse Drag Listeners (1:1 tracking + vertical scroll preservation)
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || trackItems.length < 2) return;

    const beginDrag = (clientX: number, clientY: number) => {
      if (setWidthRef.current <= 0) measureTrack();
      dragRef.current = {
        active: true,
        axis: 'none',
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastTime: performance.now(),
        vxPxPerMs: 0,
        movedPx: 0
      };
      velocityRef.current = 0;
      pendingNudgeRef.current = 0;
    };

    const moveDrag = (clientX: number, clientY: number, preventDefaultIfHorizontal?: () => void) => {
      const d = dragRef.current;
      if (!d.active) return;

      const totalDx = clientX - d.startX;
      const totalDy = clientY - d.startY;

      if (d.axis === 'none') {
        if (Math.hypot(totalDx, totalDy) < 6) return;
        // Lock to vertical if gesture is predominantly vertical so browser scroll stays 100% native
        if (Math.abs(totalDy) > Math.abs(totalDx)) {
          d.axis = 'y';
          d.active = false;
          return;
        }
        d.axis = 'x';
        d.lastX = clientX;
        d.lastTime = performance.now();
      }

      if (d.axis !== 'x') return;
      preventDefaultIfHorizontal?.();

      const now = performance.now();
      const dt = Math.max(1, now - d.lastTime);
      const deltaX = clientX - d.lastX;

      const instantVx = Math.max(-2.8, Math.min(2.8, deltaX / dt));
      d.vxPxPerMs = d.vxPxPerMs * 0.25 + instantVx * 0.75;
      d.movedPx += Math.abs(deltaX);
      d.lastX = clientX;
      d.lastTime = now;

      if (setWidthRef.current > 0) {
        offsetRef.current = wrapTrackOffset(offsetRef.current + deltaX, setWidthRef.current);
        applyTransform();
      }
    };

    const endDrag = () => {
      const d = dragRef.current;
      if (!d.active) return;

      const wasHorizontal = d.axis === 'x';
      const staleTouch = performance.now() - d.lastTime > 90;
      const releaseVx = wasHorizontal && !staleTouch ? d.vxPxPerMs * 1000 : 0;

      if (wasHorizontal) {
        velocityRef.current = reducedMotionRef.current ? 0 : Math.max(-2200, Math.min(2200, releaseVx));
        pauseAutoUntilRef.current = performance.now() + 1800;
        if (d.movedPx > 8) {
          suppressClickUntilRef.current = performance.now() + 320;
        }
      }

      d.active = false;
      d.axis = 'none';
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      beginDrag(e.touches[0].clientX, e.touches[0].clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      moveDrag(e.touches[0].clientX, e.touches[0].clientY, () => {
        if (e.cancelable) e.preventDefault();
      });
    };

    const onTouchEnd = () => endDrag();

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      beginDrag(e.clientX, e.clientY);
      const onWinMouseMove = (ev: MouseEvent) => {
        moveDrag(ev.clientX, ev.clientY);
      };
      const onWinMouseUp = () => {
        endDrag();
        window.removeEventListener('mousemove', onWinMouseMove);
        window.removeEventListener('mouseup', onWinMouseUp);
      };
      window.addEventListener('mousemove', onWinMouseMove);
      window.addEventListener('mouseup', onWinMouseUp);
    };

    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: false });
    viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', onTouchEnd, { passive: true });
    viewport.addEventListener('mousedown', onMouseDown);

    return () => {
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', onTouchEnd);
      viewport.removeEventListener('mousedown', onMouseDown);
    };
  }, [applyTransform, measureTrack, trackItems.length]);

  // Unified 60fps GPU Loop: Auto-Glide + Swipe Inertia + Arrow Button Stepping
  useEffect(() => {
    if (trackItems.length < 2) return;

    if (!inView || focused) return;
    const AUTO_GLIDE_SPEED = -28; // Calm continuous right-to-left flow (px/sec)
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const setWidth = setWidthRef.current;
      const isActivelyDraggingX = dragRef.current.active && dragRef.current.axis === 'x';

      if (setWidth > 0 && !document.hidden && !isActivelyDraggingX) {
        let nextOffset = offsetRef.current;
        let moved = false;

        // 1. Smoothly ease any queued arrow-button steps
        if (Math.abs(pendingNudgeRef.current) > 0.25) {
          const stepDelta = pendingNudgeRef.current * (1 - Math.exp(-dtSec * 11));
          nextOffset += stepDelta;
          pendingNudgeRef.current -= stepDelta;
          moved = true;
        } else if (pendingNudgeRef.current !== 0) {
          nextOffset += pendingNudgeRef.current;
          pendingNudgeRef.current = 0;
          moved = true;
        }

        // 2. Coast with smooth exponential friction after touch/mouse swipe release
        if (Math.abs(velocityRef.current) > 4) {
          nextOffset += velocityRef.current * dtSec;
          velocityRef.current *= Math.exp(-dtSec * 4.2);
          moved = true;
        } else if (velocityRef.current !== 0) {
          velocityRef.current = 0;
        }

        // 3. Calm continuous auto-glide (ramps smoothly after user interaction)
        const shouldAutoGlide =
          !paused && !reducedMotionRef.current &&
          !isHoveredRef.current &&
          !dragRef.current.active &&
          now >= pauseAutoUntilRef.current &&
          Math.abs(pendingNudgeRef.current) < 1 &&
          Math.abs(velocityRef.current) < 12;

        if (shouldAutoGlide) {
          autoRampRef.current += (1 - autoRampRef.current) * Math.min(1, dtSec * 3);
        } else {
          autoRampRef.current *= Math.exp(-dtSec * 8);
        }

        if (!paused && !reducedMotionRef.current && autoRampRef.current > 0.005) {
          nextOffset += AUTO_GLIDE_SPEED * autoRampRef.current * dtSec;
          moved = true;
        }

        if (moved) {
          offsetRef.current = wrapTrackOffset(nextOffset, setWidth);
          applyTransform();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyTransform, trackItems.length, paused, focused, inView]);

  const handleClickCapture = useCallback((e: React.MouseEvent) => {
    if (performance.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  if (!baseItems.length) return null;

  return (
    <section className="fbs-section bg-white" aria-labelledby="closing-title">
      <div className="fbs-frame">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="closing-title" className="pf-type-h2 font-bold">المزادات الحية</h2>
            <p className="pf-type-body mt-2 text-ink-soft">تابع أعلى مزايدة والوقت المتبقي، بدءًا بالأقرب للإغلاق</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/auctions" className="fbs-text-link me-2">جميع المزادات <ArrowLeft size={16} /></Link>
            {baseItems.length > 1 && (
              <>
                <button type="button" className="fbs-rail-button motion-reduce:hidden" onClick={() => setPaused(!paused)}
                  aria-label={paused ? 'استئناف حركة اللوحات' : 'إيقاف حركة اللوحات'}>
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button type="button" className="fbs-rail-button" onClick={() => nudge('prev')} aria-label="اللوحة السابقة">
                  <ChevronRight size={18} />
                </button>
                <button type="button" className="fbs-rail-button" onClick={() => nudge('next')} aria-label="اللوحة التالية">
                  <ChevronLeft size={18} />
                </button>
              </>
            )}
          </div>
        </div>
        <div
          ref={viewportRef}
          className="fbs-rail relative overflow-clip touch-pan-y select-none"
          style={{ maxWidth: `calc(${baseItems.length} * var(--rail-stride) - 1rem)` }}
          dir="ltr"
          onMouseEnter={() => { isHoveredRef.current = true; }}
          onMouseLeave={() => { isHoveredRef.current = false; }}
          onFocus={event => {
            if (!event.target.matches(':focus-visible') || !trackRef.current) return;
            const card = event.target.closest('article');
            if (!card) return;
            setFocused(true);
            pendingNudgeRef.current = velocityRef.current = 0;
            offsetRef.current = -card.offsetLeft;
            applyTransform();
          }}
          onBlur={() => setFocused(false)}
          onClickCapture={handleClickCapture}
          onDragStart={event => event.preventDefault()}
        >
          <div ref={trackRef} className="relative flex w-max gap-4 will-change-transform"
            style={baseItems.length === 1 ? { transform: 'none' } : undefined}>
            {trackItems.map((plate, index) => (
              <EndingSoonCard
                key={`${plate.id}-${index}`}
                cardRef={index === 0 ? firstSetStartRef : index === baseItems.length ? secondSetStartRef : undefined}
                duplicate={baseItems.length > 1 && (index < baseItems.length || index >= 2 * baseItems.length)}
                plate={plate}
                now={now}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
