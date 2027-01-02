'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { CatalogNavigation, CatalogQueryLink as Link } from './catalog-navigation';
import { filterCatalogSnapshot } from '@/modules/marketplace/catalog-filtering';
import type { SiteSettings } from '@/lib/site-settings-types';
import { RotateCcw, X } from 'lucide-react';
import { PlateCardSkeletonGrid } from './ui';
import { FloatingSiteActions } from './floating-site-actions';
import { CatalogStage } from './catalog-views';
import { StoreHeaderActions } from './store-header-actions';
import styles from './catalog-type-selector.module.css';
import hero from './catalog-hero.module.css';
import { CatalogTypeOptions } from './catalog-type-options';
import { plateTypeOptions, selectedPlateTypes } from '@/modules/marketplace/type-filter';
import type { MarketplaceQuery, MarketplaceResult } from '@/modules/marketplace/types';

/* Custom Luxury SVGs for Catalog Category Navigation Tabs */
function TabIconAllPlates({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="4.5" width="16" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <line x1="8" y1="4.5" x2="8" y2="15.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="1.5 1.5" />
      <path d="M4.5 10h1.5M11 8.5h3.5M11 11.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function TabIconLive({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="2.8" fill="currentColor" />
      <path d="M5.5 5.5a6.5 6.5 0 0 0 0 9M14.5 5.5a6.5 6.5 0 0 1 0 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 3a10 10 0 0 0 0 14M17 3a10 10 0 0 1 0 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.5" />
    </svg>
  );
}

function TabIconUpcoming({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 6v4.5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 2.5v-1M17.5 10h1M10 17.5v1M2.5 10h-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.4" />
    </svg>
  );
}

function TabIconElite({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 15h14l-1.5-7.5-3.5 3.5-2-5.5-2 5.5-3.5-3.5L3 15z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="currentColor" fillOpacity="0.2" />
      <circle cx="3" cy="7.5" r="1" fill="currentColor" />
      <circle cx="10" cy="5.5" r="1.1" fill="currentColor" />
      <circle cx="17" cy="7.5" r="1" fill="currentColor" />
      <path d="M4.5 15h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function TabIconSingleDigit({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2.5" y="3.5" width="15" height="13" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.8 8.2 10.5 7v6.5M9.2 13.5h2.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function queryKey(query: Record<string,string>) {
  const params = new URLSearchParams(query);
  for (const key of ['view','drawer']) params.delete(key);
  params.sort();
  return params.toString();
}

export function CatalogContent({ initialQuery, initialResult, initialSnapshot, refs, settings, auctionFilter }: {
  initialQuery: Record<string,string>;
  initialResult: MarketplaceResult;
  initialSnapshot: MarketplaceResult | null;
  refs: { cities: { id:string; name_ar:string }[]; types: { id:string; name_ar:string }[] };
  settings: Pick<SiteSettings,'announcementEnabled'|'announcementText'|'whatsappNumber'>;
  auctionFilter?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [clean,setClean] = useState(initialQuery);
  const readQuery = (params: URLSearchParams) => Object.fromEntries([...new Set(params.keys())].map(key=>[key,params.getAll(key).join(',')]));
  useEffect(() => {
    const restore = () => setClean(readQuery(new URLSearchParams(window.location.search)));
    window.addEventListener('popstate',restore);
    return () => window.removeEventListener('popstate',restore);
  },[]);
  const key = queryKey(clean);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [loaded, setLoaded] = useState({ key: queryKey(initialQuery), result: initialResult });
  const [refresh, setRefresh] = useState(0);
  const refreshedAt = useRef(Date.now());
  const hasSnapshot = snapshot !== null;
  const result = useMemo(() => snapshot ? filterCatalogSnapshot(snapshot,clean as MarketplaceQuery) : loaded.result, [snapshot,clean,loaded.result]);
  const pending = !snapshot && loaded.key !== key;
  const navigate = useCallback((href: string, replace = false) => {
    const next = new URL(href, window.location.href);
    if (next.pathname !== pathname) {
      if (replace) router.replace(href,{scroll:false}); else router.push(href,{scroll:false});
    } else if (next.href !== window.location.href) {
      setClean(readQuery(next.searchParams));
      if (replace) window.history.replaceState(null,'',next.pathname+next.search);
      else window.history.pushState(null,'',next.pathname+next.search);
    }
  }, [pathname,router]);
  useEffect(() => {
    if (hasSnapshot || loaded.key === key) return;
    const controller = new AbortController();
    const params = new URLSearchParams(key);
    params.set('auctionStatus',auctionFilter ?? 'DIRECT');
    const load = async () => {
      try {
        const response = await fetch(`/api/v1/plates?${params}`,{signal:controller.signal,cache:'no-store'});
        const body = await response.json();
        if (!response.ok || !body.data?.available) throw new Error('Catalog unavailable');
        if (!controller.signal.aborted) setLoaded({key,result:body.data});
      } catch {
        if (!controller.signal.aborted) setLoaded({key,result:{...initialResult,available:false,plates:[],total:0}});
      }
    };
    void load();
    return () => controller.abort();
  }, [key,hasSnapshot,loaded.key,auctionFilter,initialResult]);
  // Revalidate on the next interaction (or return to the tab) after 30s,
  // not on an idle polling loop. Never treat a partial inventory as complete.
  useEffect(() => {
    if (!hasSnapshot) return;
    const check = () => {
      if (document.hidden || Date.now() - refreshedAt.current < 30000) return;
      refreshedAt.current = Date.now();
      setRefresh(v=>v+1);
    };
    check();
    document.addEventListener('visibilitychange',check);
    return () => document.removeEventListener('visibilitychange',check);
  },[hasSnapshot,key]);
  useEffect(() => {
    if (!hasSnapshot || refresh === 0) return;
    const controller = new AbortController();
    fetch('/api/v1/plates?auctionStatus=DIRECT&pageSize=48',{signal:controller.signal,cache:'no-store'})
      .then(response => response.json()).then(({data}) => {
        if (controller.signal.aborted || !data?.available) return;
        if (data.total === data.plates.length && data.total <= 48) setSnapshot(data);
        else { setLoaded(previous=>({...previous,key:'__refresh__'})); setSnapshot(null); }
      }).catch(() => {});
    return () => controller.abort();
  },[hasSnapshot,refresh]);

  const isStoreMode = !auctionFilter;
  const isLive = auctionFilter === 'LIVE';
  const isUpcoming = auctionFilter === 'UPCOMING';
  const isCompleted = auctionFilter === 'COMPLETED';

  const title = isStoreMode
    ? 'متجر اللوحات'
    : isLive
      ? 'المزادات المباشرة'
      : isUpcoming
        ? 'المزادات القادمة'
        : isCompleted
          ? 'المزادات المنتهية'
          : 'اللوحات المميزة والمزادات';

  const subtitle = isStoreMode
    ? 'اختر نوع اللوحة أو ابحث بحروفها وأرقامها للشراء المباشر'
    : isLive
      ? 'تابع أعلى مزايدة والوقت المتبقي لكل لوحة'
      : isUpcoming
        ? 'تعرّف على اللوحات المطروحة ومواعيد بدء المزايدة'
        : isCompleted
          ? 'راجع تفاصيل اللوحات بعد إغلاق المزايدة'
          : 'تصفّح اللوحات حسب حالة المزاد أو نوع اللوحة';

  const currentPath =
    auctionFilter && auctionFilter !== 'ALL'
      ? `/auctions/${auctionFilter.toLowerCase()}`
      : (auctionFilter ? '/auctions' : pathname);

  const letterLabels: Record<string, string> = {
    '3_same': '3 حروف متطابقة',
    '2_same': 'حرفين متطابقة',
    first_last_same: 'أول وآخر حرف متطابق',
    all_diff: 'كل الحروف مختلفة'
  };

  const numberLabels: Record<string, string> = {
    '4_same': '4 أرقام متطابقة',
    '3_same': '3 أرقام متطابقة',
    '2_same': 'رقمين متطابقة',
    first_last_same: 'أول وآخر رقم متطابق',
    sequence: 'تسلسل أرقام',
    all_diff: 'كل الأرقام مختلفة'
  };

  const priceRangeLabels: Record<string, string> = {
    under_15k: 'أقل من 15,000 ﷼',
    '15k_50k': '15,000 - 50,000 ﷼',
    '50k_150k': '50,000 - 150,000 ﷼',
    '150k_500k': '150,000 - 500,000 ﷼',
    over_500k: 'أكثر من 500,000 ﷼'
  };

  function removeFilterUrl(key: string, valueToRemove?: string) {
    const p = new URLSearchParams(clean);
    if (valueToRemove && p.has(key)) {
      const values = key === 'type' ? selectedPlateTypes(p.get(key) ?? '') : p.get(key)!.split(',');
      const existing = values.filter((v) => v !== valueToRemove);
      if (existing.length > 0) {
        p.set(key, existing.join(','));
      } else {
        p.delete(key);
      }
    } else {
      p.delete(key);
      if (key === 'minPrice') p.delete('maxPrice');
    }
    p.delete('page');
    const qs = p.toString();
    return qs ? `${currentPath}?${qs}` : currentPath;
  }

  const breadcrumbCurrent = isStoreMode
    ? 'المتجر المباشر'
    : isLive
      ? 'المزادات المباشرة'
      : isUpcoming
        ? 'المزادات القادمة'
        : isCompleted
          ? 'المزادات المنتهية'
          : 'المزادات';

  const heroTabs = isStoreMode
    ? [
        {
          href: currentPath,
          label: 'كل اللوحات',
          mobileLabel: 'الكل',
          active: !clean.featured && !clean.digitsCount,
          icon: TabIconAllPlates,
          isLive: false
        },
        {
          href: `${currentPath}?featured=true`,
          label: 'لوحات مميزة',
          mobileLabel: 'مميزة',
          active: clean.featured === 'true',
          icon: TabIconElite,
          isLive: false
        },
        {
          href: `${currentPath}?digitsCount=1`,
          label: 'رقم واحد',
          mobileLabel: 'رقم واحد',
          active: clean.digitsCount === '1',
          icon: TabIconSingleDigit,
          isLive: false
        }
      ]
    : [
        {
          href: '/auctions',
          label: 'كل اللوحات',
          mobileLabel: 'الكل',
          active: !auctionFilter || auctionFilter === 'ALL',
          icon: TabIconAllPlates,
          isLive: false
        },
        {
          href: '/auctions/live',
          label: 'مباشر الآن',
          mobileLabel: 'مباشر',
          active: isLive,
          icon: TabIconLive,
          isLive: true
        },
        {
          href: '/auctions/upcoming',
          label: 'مزادات قادمة',
          mobileLabel: 'قادمة',
          active: isUpcoming,
          icon: TabIconUpcoming,
          isLive: false
        }
      ];

  return (
    <CatalogNavigation.Provider value={navigate}>
      {/* ============================================================== */}
      {/* 1. LUXURY PAGE HEADER HERO BANNER (HIGH-CONTRAST ROYAL NAVY)   */}
      {/* ============================================================== */}
      <section data-catalog-hero className={`${hero.hero} relative overflow-hidden border-b border-[#D9BB81]/30 pb-18 sm:pb-22 lg:pb-24 text-white ${
        settings.announcementEnabled && settings.announcementText.trim() ? 'pt-32 sm:pt-36' : 'pt-20 sm:pt-24 lg:pt-26'
      }`}>
        <FloatingSiteActions placement="catalog" whatsappNumber={settings.whatsappNumber} />
        <div className="fbs-frame relative z-10">
          {/* Concise High-Contrast Breadcrumb Trail */}
          <nav
            aria-label="مسار التصفح" data-catalog-intro="breadcrumb"
            className="mb-2 flex min-h-12 flex-wrap items-center gap-2 text-sm font-semibold text-slate-300 max-lg:pe-12"
          >
            <Link href="/" className="inline-flex min-h-11 items-center hover:text-[#F5E3BE] transition-colors">
              الرئيسية
            </Link>
            <span className="text-[#D9BB81]/60">/</span>
            <span className="text-[#F5E3BE] font-bold">{breadcrumbCurrent}</span>
          </nav>

          {/* The auction heading and tabs share one desktop measure. */}
          <div className={hero.introGroup} data-store={isStoreMode}>
          {/* Editorial Title & Subtitle with Clean Vertical Rhythm */}
          <div>
            <div className={hero.titleRow} data-store={isStoreMode} data-catalog-intro="title">
              <h1 className="pf-type-h1 font-bold text-white">{title}</h1>
              {isStoreMode && <StoreHeaderActions />}
            </div>
            <p data-catalog-intro="description" className="pf-type-body mt-3 max-w-3xl text-slate-200">
              {subtitle}
            </p>
          </div>

          {/* Unified Hero Command Bar: Category Tabs + Store Wishlist/Cart Pod */}
          <div data-catalog-intro="tabs" className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {/* Category Segmented Capsule */}
            <div className={`${hero.categoryTabs} relative w-full lg:w-auto lg:min-w-[400px] max-w-xl overflow-hidden rounded-xl border border-white/15 bg-[#0d1c30] p-1`}>
              <div className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#D9BB81]/65 to-transparent" />

              <div className="grid grid-cols-3 gap-1 w-full">
                {heroTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      aria-current={tab.active ? 'page' : undefined}
                      className={`group relative flex min-h-11 items-center justify-center gap-1 sm:gap-2 rounded-lg px-1 sm:px-3 text-center text-sm font-bold transition-all duration-200 w-full ${
                        tab.active
                          ? 'bg-[#D9BB81] text-[#071122] font-bold border border-[#D9BB81]'
                          : 'text-slate-200 hover:text-white bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 hover:border-[#D9BB81]/40'
                      }`}
                    >
                      <Icon
                        className={`hidden sm:block size-4 shrink-0 transition-colors ${
                          tab.active ? 'text-[#071122]' : 'text-[#D9BB81] group-hover:text-[#F5E3BE]'
                        }`}
                      />
                      <span className="whitespace-nowrap tracking-tight sm:hidden">{tab.mobileLabel}</span>
                      <span className="whitespace-nowrap tracking-tight hidden sm:inline">{tab.label}</span>
                      {tab.isLive && (
                        <span className="flex h-2 w-2 relative ms-0.5 shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* UNIFIED LUXURY CONTENT ZONE (CRISP HIGH-CONTRAST WARM STONE)   */}
      {/* ============================================================== */}
      <div className="relative bg-[#F2F0EA] flow-root">

        {/* 2. AUTHENTIC SAUDI PLATE TYPE VISUAL SELECTOR (نوع اللوحة)      */}
        <section aria-label="نوع اللوحة المعتمدة" className={`fbs-frame relative z-30 -mt-10 sm:-mt-12 lg:-mt-14 mb-6 sm:mb-8 ${styles.selector}`}>
        <div className={`${hero.selectorIntro} relative overflow-hidden rounded-xl border border-white/15 bg-[#0e1c2e] px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-[0_8px_18px_-12px_rgba(4,9,20,0.4)]`}>
          {/* Top Luxury Gold Accent Line */}
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d9b87f]/80 to-transparent pointer-events-none" />

          <CatalogTypeOptions currentPath={currentPath} initialType={clean.type} />

          {/* Active Filter Chips Bar (التصفيات) */}
          {(clean.type ||
            clean.digitsCount ||
            clean.city ||
            clean.featured ||
            clean.q ||
            clean.minPrice ||
            clean.maxPrice ||
            clean.priceRange ||
            clean.lettersPattern ||
            clean.numbersPattern) && (
              <div className={styles.filterSummary} data-catalog-filter-summary>
                <span className={styles.summaryTitle}>التصفية</span>
                <div className={styles.filterChips} role="group" aria-label="التصفيات النشطة">

                {clean.type && (selectedPlateTypes(clean.type).length
                  ? selectedPlateTypes(clean.type)
                  : [clean.type]).map(type => (
                    <Link key={type} href={removeFilterUrl('type', type)} className={styles.filterChip} aria-label={`إزالة تصفية ${type}`}>
                      <span>{plateTypeOptions.find(option => option.value === type)?.label ?? type}</span>
                      <X size={14} aria-hidden="true" />
                    </Link>
                  ))}

                {/* Price Range Chip */}
                {(clean.minPrice || clean.maxPrice) && (
                  <Link
                    href={removeFilterUrl('minPrice')}
                    className={styles.filterChip}
                  >
                    <span>
                      السعر:{' '}
                      {clean.minPrice ? `من ${Number(clean.minPrice).toLocaleString()}` : ''}{' '}
                      {clean.maxPrice ? `إلى ${Number(clean.maxPrice).toLocaleString()}` : ''} ﷼
                    </span>
                    <X size={12} />
                  </Link>
                )}

                {clean.priceRange && (
                  <Link
                    href={removeFilterUrl('priceRange')}
                    className={styles.filterChip}
                  >
                    <span>السعر: {priceRangeLabels[clean.priceRange] || clean.priceRange}</span>
                    <X size={12} />
                  </Link>
                )}

                {/* Letter Pattern Chips */}
                {clean.lettersPattern &&
                  clean.lettersPattern.split(',').filter(Boolean).map((pat) => (
                    <Link
                      key={pat}
                      href={removeFilterUrl('lettersPattern', pat)}
                      className={styles.filterChip}
                    >
                      <span>حروف: {letterLabels[pat] || pat}</span>
                      <X size={12} />
                    </Link>
                  ))}

                {/* Number Pattern Chips */}
                {clean.numbersPattern &&
                  clean.numbersPattern.split(',').filter(Boolean).map((pat) => (
                    <Link
                      key={pat}
                      href={removeFilterUrl('numbersPattern', pat)}
                      className={styles.filterChip}
                    >
                      <span>أرقام: {numberLabels[pat] || pat}</span>
                      <X size={12} />
                    </Link>
                  ))}

                {clean.digitsCount && (
                  <Link
                    href={removeFilterUrl('digitsCount')}
                    className={styles.filterChip}
                  >
                    <span>الخانة: {clean.digitsCount} {clean.digitsCount === '1' ? 'رقم' : 'أرقام'}</span>
                    <X size={12} />
                  </Link>
                )}

                {clean.city && (
                  <Link
                    href={removeFilterUrl('city')}
                    className={styles.filterChip}
                  >
                    <span>المدينة: {clean.city}</span>
                    <X size={12} />
                  </Link>
                )}

                {clean.featured && (
                  <Link
                    href={removeFilterUrl('featured')}
                    className={styles.filterChip}
                  >
                    <TabIconElite className="w-3.5 h-3.5 text-gold" />
                    <span>لوحات النخبة</span>
                    <X size={12} />
                  </Link>
                )}

                {clean.q && (
                  <Link
                    href={removeFilterUrl('q')}
                    className={styles.filterChip}
                  >
                    <span>بحث: &quot;{clean.q}&quot;</span>
                    <X size={12} />
                  </Link>
                )}

                </div>
                <Link
                  href={clean.view ? `${currentPath}?view=${encodeURIComponent(clean.view)}` : currentPath}
                  className={styles.clearFilters}
                >
                  <RotateCcw size={11} />
                  <span>مسح الكل</span>
                </Link>
              </div>
            )}
        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. CATALOG CONTENT: FULL-WIDTH STAGE BAR & 3 VIEW MODES        */}
      {/* ============================================================== */}
      <section className="relative pb-16 sm:pb-24">
        <CatalogStage
          plates={result.plates}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          clean={clean}
          cities={refs.cities}
          types={refs.types}
          currentPath={currentPath}
          configured={result.configured}
          available={result.available}
          queryPending={pending}
          savedInventory={snapshot?.plates}
          mode={isStoreMode ? 'store' : 'auction'}
        />
      </section>
      </div>
    </CatalogNavigation.Provider>
  );
}

export function CatalogSkeleton() {
  return (
    <>
      {/* 1. Luxury Hero Skeleton with Shimmer */}
      <section className={`${hero.hero} relative overflow-hidden border-b border-[#D9BB81]/30 pt-20 sm:pt-24 lg:pt-26 pb-18 sm:pb-22 lg:pb-24 text-white`}>
        <div className="fbs-frame relative z-10 space-y-4">
          <div className="h-4 w-36 rounded-md skeleton-shimmer-dark" />
          <div className="h-10 w-full max-w-[380px] rounded-xl skeleton-shimmer-dark" />
          <div className="h-4 w-full max-w-lg rounded-md skeleton-shimmer-dark" />
          <div className="mt-6 pt-4 border-t border-white/10">
            <div className="grid grid-cols-3 gap-1.5 max-w-lg p-1 rounded-2xl border border-[#D9BB81]/25 bg-[#060E1F]/90">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-9 w-full rounded-xl skeleton-shimmer-dark" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Overlapping 3-Plate Type Selector Skeleton + Full-Width Stage Bar + Full-Height 2-Column Skeleton */}
      <div className="relative bg-[#F2F0EA] flow-root pb-16 sm:pb-24">
        <section className={`fbs-frame relative z-30 -mt-10 sm:-mt-12 lg:-mt-14 mb-6 sm:mb-8 ${styles.selector}`}>
          <div className="rounded-xl border border-[#D9BB81]/35 bg-[#071020] px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-xl">
            <div className={styles.options}>
              {[1, 2, 3].map((i) => (
                <div key={i} className={styles.option}>
                  <div className={styles.optionLabel}><div className="h-5 w-20 rounded-md skeleton-shimmer-dark" /></div>
                  <div className={`${styles.optionPreview} aspect-[52/11] rounded-lg skeleton-shimmer-dark`} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="fbs-frame">
          {/* Full-Width Stage Bar Skeleton (Filter Button + Search Bar + View Toggle) */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-white p-2.5 sm:px-4 sm:py-3 shadow-xs">
            <div className="flex flex-1 flex-wrap sm:flex-nowrap items-center gap-2.5 min-w-0">
              <div className="h-10 w-24 rounded-xl skeleton-shimmer shrink-0" />
              <div className="h-10 flex-1 min-w-[200px] max-w-md rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-10 w-44 rounded-xl skeleton-shimmer shrink-0" />
          </div>

          {/* Default 4-Column Plates Grid Skeleton (8 cards = 2 rows × 4 columns) */}
          <div className="min-w-0">
            <PlateCardSkeletonGrid count={8} />
          </div>
        </div>
      </div>
    </>
  );
}

