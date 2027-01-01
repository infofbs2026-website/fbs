'use client';

import { memo, useEffect, useEffectEvent, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pause, Play } from 'lucide-react';
import { PlateVisualizer } from '@/components/ui';
import { SarSymbol, formatEnglishAmount } from '@/components/sar-symbol';
import type { MarketplacePlate } from '@/modules/marketplace/types';
import type { AuctionSnapshot } from '@/modules/realtime/types';
import { applyHeroSnapshot, liveHeroQueue, pastHeroQueue, type HeroPlate } from './hero-auctions';

interface HeroAuctionCardProps {
  initialPlate?: MarketplacePlate;
  pastAuctions: MarketplacePlate[];
  asOf: number;
  allLivePlates: MarketplacePlate[];
  outOfView?: boolean;
  mobileAction: ReactNode;
}

const PreparedPlate = memo(PlateVisualizer);

/**
 * Reuse the current and adjacent SVGs. The outgoing artwork stays mounted
 * while the prepared incoming artwork takes over inside one reserved stage.
 * Auction selection, amount, countdown and links continue to use current.
 */
function HeroPlateStage({ current, queue }: { current: HeroPlate; queue: HeroPlate[] }) {
  const [visual, setVisual] = useState<{ active: HeroPlate; previous: HeroPlate | null }>(
    () => ({ active: current, previous: null })
  );
  if (visual.active.auction.id !== current.auction.id) {
    setVisual({ active: current, previous: visual.active });
  }
  const candidates = [current, queue[1], queue[queue.length - 1], visual.previous]
    .filter((plate): plate is HeroPlate => Boolean(plate));
  const seen = new Set<string>();
  const artwork = candidates.filter(plate => {
    if (seen.has(plate.auction.id)) return false;
    seen.add(plate.auction.id);
    return true;
  }).sort((a, b) => a.auction.id.localeCompare(b.auction.id));

  return (
    <div className="hero-plate hero-plate-stage mt-2" data-hero-plate-stage>
      {artwork.map(plate => {
        const active = plate.auction.id === current.auction.id;
        const outgoing = !active && plate.auction.id === visual.previous?.auction.id;
        return (
          <div
            key={plate.auction.id}
            data-hero-plate-id={plate.auction.id}
            data-hero-plate-state={active ? 'active' : outgoing ? 'outgoing' : 'standby'}
            aria-hidden={active ? undefined : true}
            className="hero-plate-layer"
            onTransitionEnd={event => {
              if (!active || event.target !== event.currentTarget || event.propertyName !== 'opacity') return;
              setVisual(previous => previous.previous && previous.active.auction.id === current.auction.id
                ? { ...previous, previous: null } : previous);
            }}
          >
            <PreparedPlate
              lettersAr={plate.lettersAr}
              lettersEn={plate.lettersEn}
              numbers={plate.numbers}
              plateType={plate.type}
              compact
              dark
            />
          </div>
        );
      })}
    </div>
  );
}

function splitCountdown(seconds: number | null) {
  const total = seconds ?? 0;
  const parts = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
  return ['يوم', 'ساعة', 'دقيقة', 'ثانية'].map((label, i) => ({
    label,
    value: seconds === null ? '—' : String(parts[i]).padStart(2, '0'),
  }));
}

export function HeroAuctionCard({ initialPlate, allLivePlates, pastAuctions, asOf, mobileAction, outOfView }: HeroAuctionCardProps) {
  const [plates, setPlates] = useState(allLivePlates);
  const [selectedId, setSelectedId] = useState(initialPlate?.auction?.id);
  const [now, setNow] = useState<number | null>(null);
  const clockOffset = useRef(0);
  const [manualPause, setManualPause] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [linkFocused, setLinkFocused] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const paused = outOfView || manualPause || hovered || touching || linkFocused;
  const live = liveHeroQueue(plates, selectedId, now ?? asOf);
  const ended = live.length === 0;
  const queue = ended ? pastHeroQueue([...plates, ...pastAuctions], selectedId, now ?? asOf) : live;
  const current = queue[0];
  const auctionId = live[0]?.auction.id;
  const [flashId, setFlashId] = useState<string | null>(null);

  // Absolute deadlines also catch up after a background tab or a locked phone.
  useEffect(() => {
    if (!auctionId) return;
    const tick = () => setNow(Date.now() + clockOffset.current);
    const initial = window.setTimeout(tick, 0);
    const ticker = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(ticker);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [auctionId]);

  // Keep the server's effective deadline (including late-bid extensions) and price
  // on the auction itself so switching slides cannot mix two auctions' data.
  const syncSnapshot = useEffectEvent((snapshot: AuctionSnapshot) => {
    if (!current || current.auction.id !== snapshot.auctionId || Number(current.auction.version) > snapshot.version) return;
    const serverTime = Date.parse(snapshot.serverTime);
    if (Number.isFinite(serverTime)) {
      clockOffset.current = serverTime - Date.now();
      setNow(serverTime);
    }
    if (snapshot.currentBid && current.auction.currentPriceHalalas !== snapshot.currentBid) {
      setFlashId(snapshot.auctionId);
    }
    setPlates(list => applyHeroSnapshot(list, snapshot));
  });

  useEffect(() => {
    if (!auctionId) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const response = await fetch(`/api/v1/auctions/${auctionId}/snapshot`, {
          cache: 'no-store', signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setPlates(list => list.filter(plate => plate.auction?.id !== auctionId));
          return;
        }
        if (!response.ok) return;
        const snapshot: AuctionSnapshot = (await response.json()).data;
        if (!snapshot || controller.signal.aborted || snapshot.auctionId !== auctionId) return;
        syncSnapshot(snapshot);
      } catch {
        // The last confirmed deadline still applies offline.
      } finally {
        pending = false;
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [auctionId]);

  useEffect(() => {
    if (!flashId) return;
    const timeout = window.setTimeout(() => setFlashId(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [flashId]);

  // Recheck the inventory once per group of elapsed deadlines, including the
  // last card. A bid may have extended an off-screen auction since its snapshot.
  const elapsed = now === null ? '' : plates
    .filter(p => p.auction?.status === 'LIVE' && Date.parse(p.auction.endsAt) <= now)
    .map(p => p.auction?.id).join(',');
  useEffect(() => {
    if (!elapsed) return;
    const expiredIds = new Set(elapsed.split(','));
    const controller = new AbortController();
    async function recheck() {
      try {
        const response = await fetch('/api/v1/plates?auctionStatus=LIVE&pageSize=12', {
          signal: controller.signal, cache: 'no-store',
        });
        if (!response.ok) return;
        const { data } = await response.json();
        if (controller.signal.aborted || !data?.available || !Array.isArray(data.plates)) return;
        const updates: MarketplacePlate[] = data.plates;
        setPlates(list => list.map(plate => {
          if (!plate.auction || !expiredIds.has(plate.auction.id)) return plate;
          const fresh = updates.find(next => next.auction?.id === plate.auction?.id);
          return fresh?.auction && Number(fresh.auction.version) >= Number(plate.auction.version)
            ? fresh : plate;
        }));
      } catch {
        // Do not reintroduce expired items if the refresh fails.
      }
    }
    void recheck();
    return () => controller.abort();
  }, [elapsed]);

  if (!current) {
    return (
      <div id="hero-auction-card" className="w-full rounded-2xl border border-white/20 bg-[#08162B]/75 p-4 text-center backdrop-blur-2xl">
        <p className="my-3 text-sm text-slate-100">لا توجد مزادات متاحة للعرض حاليًا</p>
        <div className="hero-mobile-action mt-2 lg:hidden">{mobileAction}</div>
      </div>
    );
  }

  const { auction } = current;
  const timeLeft = now === null ? null : Math.ceil((Date.parse(auction.endsAt) - now) / 1000);
  const auctionUrl = !ended && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(auction.id)
    ? `/auction-room/${auction.id}`
    : `/plates/${current.slug}`;
  const title = `${current.lettersAr.join(' ')} ${current.numbers}`;
  const multiple = queue.length > 1;
  const amount = formatEnglishAmount(auction.currentPriceHalalas);

  function finishSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = touch.current;
    touch.current = null;
    setTouching(false);
    if (!start || !multiple || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
      setSelectedId(queue[dx < 0 ? 1 : queue.length - 1].auction.id);
    }
  }

  return (
    <div
      id="hero-auction-card"
      role="region"
      aria-label={ended ? 'المزادات المنتهية' : 'المزادات المباشرة'}
      className="relative w-full touch-pan-y overflow-hidden rounded-xl border border-white/20 bg-[#08162B]/88 px-3 pb-3 pt-1 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.54)] backdrop-blur-md transition-colors duration-300 hover:border-white/30 sm:px-5"
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onTouchStart={event => {
        if (!multiple) return;
        const point = event.touches[0];
        touch.current = { x: point.clientX, y: point.clientY };
        setTouching(true);
      }}
      onTouchEnd={finishSwipe}
      onTouchCancel={() => { touch.current = null; setTouching(false); }}
    >
      {multiple && (
        <div className="absolute inset-x-4 top-0 h-[2px] overflow-hidden bg-white/10 motion-reduce:hidden" aria-hidden="true">
          <div
            key={`${auction.id}-${ended ? 'past' : 'live'}`}
            className="h-full origin-right bg-gold"
            style={{ animation: 'auction-progress 5200ms linear forwards', animationPlayState: paused ? 'paused' : 'running' }}
            onAnimationEnd={() => { if (queue[1]) setSelectedId(queue[1].auction.id); }}
          />
        </div>
      )}

      <div className="flex min-h-[44px] items-center justify-between">
        {ended ? (
          <span className="text-[14px] font-bold text-gold-light">مزاد منتهٍ</span>
        ) : (
          <span className="inline-flex items-center gap-2 text-[14px] font-bold text-emerald-300">
            <span className="size-2 rounded-full bg-emerald-400" />
            مزاد مباشر
          </span>
        )}
        {multiple && (
          <button
            type="button"
            className="ms-auto inline-flex size-11 items-center justify-center text-slate-200 hover:text-gold-light motion-reduce:hidden"
            onClick={() => setManualPause(value => !value)}
            aria-label={manualPause ? 'استئناف عرض المزادات' : 'إيقاف عرض المزادات مؤقتًا'}
          >
            {manualPause ? <Play size={14} /> : <Pause size={14} />}
          </button>
        )}
        {multiple && (
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-gold-light hover:text-white motion-reduce:w-auto" aria-label="المزاد التالي"
            onClick={() => setSelectedId(queue[1].auction.id)}
          >
            <span className="hidden motion-reduce:inline">المزاد التالي</span> <ArrowLeft size={16} />
          </button>
        )}
      </div>

      <HeroPlateStage current={current} queue={queue} />

      <div className={`hero-bid-details my-3 grid items-center gap-2 rounded-lg bg-white/[0.045] py-2 text-center ${amount.length > 11 ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_minmax(132px,1.1fr)]'}`}>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-slate-200">{auction.bidCount ? (ended ? 'آخر مزايدة' : 'أعلى مزايدة') : 'سعر البداية'}</p>
          <div className={`mt-1 flex items-center justify-center gap-1 font-norwester tabular-nums transition-colors ${amount.length > 8 ? 'text-[16px]' : 'text-[20px]'} ${flashId === auction.id ? 'text-gold' : 'text-white'}`}>
            <span dir="ltr">{amount}</span>
            <SarSymbol ariaHidden={false} className="size-4 shrink-0 text-gold" />
          </div>
        </div>
        {ended ? (
          <div className={amount.length > 11 ? '' : 'border-s border-white/20 ps-2'}>
            <p className="text-xs font-semibold text-slate-200">عدد المزايدات</p>
            <bdi dir="ltr" className="mt-1 block font-norwester text-xl">{auction.bidCount.toLocaleString('en-US')}</bdi>
          </div>
        ) : (
          <div className={amount.length > 11 ? '' : 'border-s border-white/20 ps-2'}>
            <p className="text-[12px] font-semibold text-slate-200">الوقت المتبقي</p>
            <div className="mt-1 grid grid-cols-4" dir="ltr" role="timer">
              {splitCountdown(timeLeft).map(unit => (
                <div key={unit.label} className="flex flex-col items-center gap-1">
                  <span className="text-[12px] leading-none text-gold-light">{unit.label}</span>
                  <span className={`font-norwester text-[16px] leading-none tabular-nums ${timeLeft !== null && timeLeft < 600 ? 'text-red-300' : 'text-white'}`}>
                    {unit.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Link
        href={auctionUrl}
        onFocus={() => setLinkFocused(true)}
        onBlur={() => setLinkFocused(false)}
        className="group btn btn-gold w-full h-11 min-h-[44px] items-center justify-center gap-2 px-3 text-[14px] font-bold"
      >
        <span>{ended ? 'تفاصيل المزاد' : 'دخول المزاد'}</span>
        <span className="sr-only"> للوحة {title}</span>
        <ArrowLeft size={16} className="shrink-0 transition-transform group-hover:-translate-x-1" />
      </Link>
      <div className="hero-mobile-action mt-2 lg:hidden">{mobileAction}</div>
    </div>
  );
}
