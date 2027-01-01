'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useDrawerFocus } from './use-drawer-focus';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  LayoutGrid,
  RectangleHorizontal,
  Table as TableIcon,
  ArrowRight,
  ArrowLeft,
  Gavel,
  ShieldCheck,
  SlidersHorizontal,
  Clock,
  Search,
  X,
  Heart,
  ShoppingCart,
  ShoppingBag,
  Check,
  Trash2,
  CheckCircle2,
  Lock
} from 'lucide-react';
import type { MarketplacePlate } from '@/modules/marketplace/types';
import {
  PlateCard,
  EmptyState,
  FbsStageWatermark,
  PlateVisualizer,
  normalizePlateType,
  statusLabels
} from '@/components/ui';
import { CatalogFilters, catalogFilterKey } from '@/components/catalog-filters';
import { SharePlateButton } from '@/components/share-plate-button';
import { SarSymbol, formatEnglishAmount } from '@/components/sar-symbol';
import ledger from './plate-ledger.module.css';
import drawer from './store-drawer.module.css';
import { CatalogQueryLink, useCatalogNavigation } from './catalog-navigation';
import { ScrollReveal } from './home-motion';
import { publishStoreCounts } from './store-saved-counts';
import { parseSavedIds, savedPlates, isSavedPlateId, STORE_CART_KEY, STORE_WISHLIST_KEY, STORE_UPDATE_EVENT } from '@/modules/marketplace/saved-store';

export type ViewMode = 'grid' | 'wide' | 'table';

interface CatalogStageProps {
  plates: MarketplacePlate[];
  total: number;
  page: number;
  pageSize: number;
  clean: Record<string, string>;
  cities: { id: string; name_ar: string }[];
  types: { id: string; name_ar: string }[];
  currentPath: string;
  configured: boolean;
  available: boolean;
  queryPending?: boolean;
  savedInventory?: MarketplacePlate[];
  mode?: 'auction' | 'store';
}

/* Luxury Page Icon SVG (أيقونة صفحة فاخرة تدل على صفحات المعروض) */
function CatalogPageIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" strokeDasharray="1.5 1.5" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function PaginationControl({ direction, href }: { direction: 'previous' | 'next'; href?: string }) {
  const isPrevious = direction === 'previous';
  const label = isPrevious ? 'الصفحة السابقة' : 'الصفحة التالية';
  const baseClass =
    'group inline-flex min-h-11 w-full sm:w-auto sm:min-w-[72px] items-center justify-center gap-2.5 rounded-xl border px-3.5 sm:px-4 py-2 transition-all';

  // For Next Page (Right slot): ArrowRight (->) + Page SVG
  // For Previous Page (Left slot): Page SVG + ArrowLeft (<-)
  const content = (
    <>
      <span className="sr-only">{label}</span>
      {!isPrevious ? (
        <>
          <ArrowRight
            size={15}
            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 text-neutral-600 group-hover:text-[#9E7B35]"
            aria-hidden="true"
          />
          <CatalogPageIcon className="w-4 h-4 text-[#9E7B35] shrink-0 transition-transform duration-200 group-hover:scale-110" />
        </>
      ) : (
        <>
          <CatalogPageIcon className="w-4 h-4 text-[#9E7B35] shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <ArrowLeft
            size={15}
            className="shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5 text-neutral-600 group-hover:text-[#9E7B35]"
            aria-hidden="true"
          />
        </>
      )}
    </>
  );

  if (!href) {
    return (
      <button
        type="button"
        disabled
        title={label}
        aria-label={label}
        className={`${baseClass} cursor-not-allowed border-neutral-200/80 bg-neutral-100/70 text-neutral-400 opacity-60`}
      >
        {content}
      </button>
    );
  }

  return (
    <CatalogQueryLink
      href={href}
      title={label}
      aria-label={label}
      className={`${baseClass} border-[#E2DFD6] bg-white text-neutral-800 shadow-2xs hover:border-[#9E7B35] hover:bg-[#FAF7F0] hover:shadow-xs active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E7B35]`}
    >
      {content}
    </CatalogQueryLink>
  );
}

/**
 * 1. Wide Luxury Plate Card (كارت عريض كبير ومميز)
 */
export function PlateCardWide({
  plate,
  mode = 'auction',
  isFavorite = false,
  isInCart = false,
  onToggleFavorite,
  onToggleCart,
  onBuyNow
}: {
  plate: MarketplacePlate;
  mode?: 'auction' | 'store';
  isFavorite?: boolean;
  isInCart?: boolean;
  onToggleFavorite?: (plate: MarketplacePlate) => void;
  onToggleCart?: (plate: MarketplacePlate) => void;
  onBuyNow?: (plate: MarketplacePlate) => void;
}) {
  const isStore = mode === 'store';
  const isLive = plate.auction?.status === 'LIVE';
  const isUpcoming =
    plate.auction?.status === 'SCHEDULED' || plate.auction?.status === 'REGISTRATION_OPEN';
  const statusText = statusLabels[plate.auction?.status ?? plate.status] ?? 'غير متاح';
  const rawPrice = isStore
    ? plate.priceHalalas ?? plate.auction?.currentPriceHalalas ?? '0'
    : plate.auction?.currentPriceHalalas ?? plate.priceHalalas ?? '0';

  const normType = normalizePlateType(plate.type);
  const isTransport = normType === 'transport';
  const isSmall = normType === 'small';
  const typeLabel = isTransport ? 'نقل خاص' : isSmall ? 'صغيرة' : 'خصوصي';
  const plateLabel = `${plate.lettersAr.join(' ')} ${plate.numbers}`;

  return (
    <article
      data-pf-audit="plate-card-wide"
      className="group relative flex flex-col xl:flex-row items-stretch justify-between rounded-2xl border border-[#E7E5DF] hover:border-[#D9BB81] bg-white shadow-[0_4px_16px_rgba(20,36,60,0.04)] hover:shadow-[0_12px_28px_rgba(20,36,60,0.08)] transition-all duration-300 p-3.5 sm:p-4 gap-4 overflow-hidden"
    >
      {/* Top Specular Edge */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D9BB81]/40 to-transparent pointer-events-none" />

      {/* Main Content Group: Plate + Details side-by-side from sm+ */}
      <div className="flex flex-col sm:flex-row items-stretch gap-4 flex-1 min-w-0">
        {/* Right: Plate Showcase Canvas with Etched FBS Watermark */}
        <Link
          prefetch={false} href={`/plates/${plate.slug}`}
          className="relative overflow-hidden w-full sm:w-[284px] xl:w-[312px] min-h-[134px] sm:min-h-[148px] shrink-0 rounded-[9px] px-2.5 py-5 sm:px-3.5 sm:py-6 flex items-center justify-center bg-gradient-to-b from-[#FFFFFF] via-[#F6F8FC] to-[#EBF0F6] border border-[#94A3B8] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_2px_6px_rgba(15,23,42,0.04)] group-hover:border-[#D9BB81] transition-all"
        >
          <FbsStageWatermark />
          <div className="relative z-10 w-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.02]">
            <PlateVisualizer
              lettersAr={plate.lettersAr}
              lettersEn={plate.lettersEn}
              numbers={plate.numbers}
              plateType={plate.type}
              compact
            />
          </div>
        </Link>

        {/* Center: Details */}
        <div className="flex flex-1 flex-col justify-between py-0.5 min-w-0">
          <div>
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              {isStore ? (
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 pf-type-micro font-bold shadow-2xs ${
                    isTransport
                      ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                      : isSmall
                        ? 'bg-slate-100 text-slate-700 border border-slate-200'
                        : 'bg-[#FAF9F6] text-[#14243C] border border-[#E5E2D9]'
                  }`}
                >
                  <span>{typeLabel}</span>
                </span>
              ) : (
                <>
                  {isLive ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 pf-type-micro font-bold text-emerald-700 border border-emerald-200/80 shadow-2xs">
                      <span className="relative flex h-1.5 w-1.5 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]" />
                      </span>
                      <span>{statusText}</span>
                    </span>
                  ) : isUpcoming ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 pf-type-micro font-bold text-amber-800 border border-amber-200/80 shadow-2xs">
                      <Clock size={11} strokeWidth={2.5} className="shrink-0" />
                      <span>{statusText}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-lg bg-[#FAF9F6] px-2.5 py-1 pf-type-micro font-bold text-[#14243C] border border-[#E5E2D9] shadow-2xs">
                      {statusText}
                    </span>
                  )}

                  <span
                    className={`inline-flex items-center rounded-lg px-2.5 py-1 pf-type-micro font-bold shadow-2xs ${
                      isTransport
                        ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                        : isSmall
                          ? 'bg-slate-100 text-slate-700 border border-slate-200'
                          : 'bg-[#FAF9F6] text-[#14243C] border border-[#E5E2D9]'
                    }`}
                  >
                    <span>{typeLabel}</span>
                  </span>
                </>
              )}
            </div>

            {/* Plate typography headline */}
            <Link prefetch={false} href={`/plates/${plate.slug}`} className="block group-hover:text-[#9E7B35] transition-colors">
              <h3 className="pf-type-h3 font-black text-[#14243C] tracking-tight flex flex-wrap items-center gap-2">
                <span>{plate.lettersAr.join(' ')}</span>
                <span className="font-norwester text-[#9E7B35] font-black text-xl sm:text-2xl">{plate.numbers}</span>
                <span className="font-norwester pf-type-micro text-slate-400 font-bold" dir="ltr">
                  ({plate.lettersEn.join('')}-{plate.numbers})
                </span>
              </h3>
            </Link>
          </div>

          <p className="pf-type-micro text-[#64748B] font-medium mt-2">
            {isStore
              ? 'بيع مباشر بالسعر المعروض'
              : 'راجع تفاصيل اللوحة وشروط المشاركة في المزاد'}
          </p>
        </div>
      </div>

      {/* Left: Price & Action Controls */}
      {isStore ? (
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between xl:justify-end border-t xl:border-t-0 xl:border-s border-[#ECE9E2] pt-3 xl:pt-0 xl:ps-5 xl:min-w-[295px] gap-3 shrink-0">
          <div>
            <span className="pf-type-micro font-semibold text-[#64748B] block mb-0.5">
              السعر المطلوب
            </span>
            <div className="flex items-baseline gap-1 text-[#14243C]" dir="rtl">
              <span className="tabular-nums tracking-tight font-norwester text-xl sm:text-2xl font-black text-[#14243C] leading-none" dir="ltr">
                {formatEnglishAmount(rawPrice)}
              </span>
              <SarSymbol className="w-3.5 h-3.5 text-[#9E7B35] inline-block self-center shrink-0" />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleFavorite?.(plate)}
              aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
              title={isFavorite ? 'في المفضلة' : 'إضافة للمفضلة'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                isFavorite
                  ? 'border-rose-300 bg-rose-50 text-rose-600 shadow-2xs'
                  : 'border-[#E5E2D9] bg-[#FAF9F6] text-slate-500 hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-600'
              }`}
            >
              <Heart size={15} className={isFavorite ? 'fill-rose-500 text-rose-600' : ''} />
            </button>

            <button
              type="button"
              onClick={() => onToggleCart?.(plate)}
              aria-label={isInCart ? 'في سلة الشراء' : 'إضافة إلى سلة الشراء'}
              title={isInCart ? 'مضافة في سلة الشراء' : 'إضافة لسلة الشراء'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                isInCart
                  ? 'border-[#9E7B35] bg-[#FAF7F0] text-[#8C6B2D] shadow-2xs'
                  : 'border-[#E5E2D9] bg-[#FAF9F6] text-slate-500 hover:border-[#D9BB81] hover:bg-[#FAF7F0] hover:text-[#8C6B2D]'
              }`}
            >
              {isInCart ? <Check size={15} strokeWidth={2.5} /> : <ShoppingCart size={15} />}
            </button>

            <SharePlateButton slug={plate.slug} plateLabel={plateLabel} size="md" />

            <button
              type="button"
              onClick={() => onBuyNow?.(plate)}
              className="group/btn min-h-11 py-2 px-4 rounded-xl bg-[#14243C] hover:bg-[#08162B] text-white text-sm font-bold shadow-2xs hover:shadow-xs active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag size={13} className="text-[#D9BB81] shrink-0" />
              <span>شراء</span>
              <ArrowLeft size={12} className="text-[#D9BB81] shrink-0 transition-transform duration-200 group-hover/btn:-translate-x-0.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row xl:flex-col justify-between items-start sm:items-center xl:items-end border-t xl:border-t-0 xl:border-s border-[#ECE9E2] pt-3 xl:pt-0 xl:ps-5 xl:min-w-[235px] gap-3 shrink-0">
          <div className="flex flex-wrap items-center xl:items-end justify-between w-full sm:w-auto xl:w-full gap-2">
            <div>
              <span className="pf-type-micro font-semibold text-[#64748B] block text-start xl:text-end mb-0.5">
                {plate.auction ? 'سعر المزاد' : 'السعر المطلوب'}
              </span>
              <div className="flex items-baseline gap-1 text-[#14243C] justify-start xl:justify-end" dir="rtl">
                <span className="tabular-nums tracking-tight font-norwester text-xl sm:text-2xl font-black text-[#14243C] leading-none" dir="ltr">
                  {formatEnglishAmount(rawPrice)}
                </span>
                <SarSymbol className="w-3.5 h-3.5 text-[#9E7B35] inline-block self-center shrink-0" />
              </div>
            </div>

            {plate.auction?.bidCount !== undefined && plate.auction.bidCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-[#E5E2D9] px-2.5 py-1 pf-type-micro font-bold text-[#14243C] shrink-0">
                <Gavel size={12} className="text-[#9E7B35] shrink-0" />
                <span className="font-norwester font-black">{plate.auction.bidCount}</span>
                <span className="text-[#64748B]">مزايدة</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto xl:w-full">
            <SharePlateButton slug={plate.slug} plateLabel={plateLabel} size="md" />
            <Link
              prefetch={false} href={`/plates/${plate.slug}`}
              className="group/btn flex-1 sm:min-w-[185px] min-h-11 py-2 px-4 rounded-xl bg-[#14243C] hover:bg-[#08162B] text-white text-sm font-bold shadow-2xs hover:shadow-xs active:scale-[0.99] transition-all flex items-center justify-center gap-1.5"
            >
              <Gavel size={13} className="text-[#D9BB81] shrink-0 transition-transform duration-200 group-hover/btn:-rotate-12" />
              <span>{isLive ? 'دخول المزاد' : plate.auction ? 'تفاصيل المزاد' : 'تفاصيل اللوحة'}</span>
              <ArrowLeft size={13} className="text-[#D9BB81] shrink-0 transition-transform duration-200 group-hover/btn:-translate-x-1" />
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * 2. Detailed Ledger Table (جدول تفصيلي)
 */
export function PlateTableView({
  plates,
  mode = 'auction',
  wishlistIds = [],
  cartIds = [],
  onToggleFavorite,
  onToggleCart,
  onBuyNow
}: {
  plates: MarketplacePlate[];
  mode?: 'auction' | 'store';
  wishlistIds?: string[];
  cartIds?: string[];
  onToggleFavorite?: (plate: MarketplacePlate) => void;
  onToggleCart?: (plate: MarketplacePlate) => void;
  onBuyNow?: (plate: MarketplacePlate) => void;
}) {
  const isStore = mode === 'store';

  return (
    <div className={ledger.container} data-plate-ledger={mode} dir="rtl">
      <div role="table" aria-label={isStore ? 'جدول لوحات المتجر' : 'جدول المزادات'} className={ledger.table}>
        <div role="row" className={`${ledger.line} ${ledger.header}`}>
          <div role="columnheader" className={ledger.plate}>لوحة المركبة</div>
          <div role="columnheader" className={`${ledger.type} ${ledger.desktopHeader}`}>نوع اللوحة</div>
          <div role="columnheader" className={`${ledger.status} ${ledger.desktopHeader}`}>{isStore ? 'التوثيق' : 'حالة المزاد'}</div>
          <div role="columnheader" className={ledger.price}>{isStore ? 'السعر المطلوب' : 'سعر المزاد'}</div>
          <div role="columnheader" className={`${ledger.tools} ${ledger.desktopHeader}`}>{isStore ? 'حفظ ومشاركة' : 'المزايدات'}</div>
          <div role="columnheader" className={`${ledger.action} ${ledger.desktopHeader}`}>الإجراء</div>
        </div>
        <div role="rowgroup">
          {plates.length === 0 ? (
            <div role="row" className={ledger.empty}><div role="cell">لا توجد لوحات تطابق معايير التصفية.</div></div>
          ) : plates.map(plate => {
            const isLive = plate.auction?.status === 'LIVE';
            const isUpcoming = plate.auction?.status === 'SCHEDULED' || plate.auction?.status === 'REGISTRATION_OPEN';
            const statusText = statusLabels[plate.auction?.status ?? plate.status] ?? 'غير متاح';
            const rawPrice = isStore
              ? plate.priceHalalas ?? plate.auction?.currentPriceHalalas ?? '0'
              : plate.auction?.currentPriceHalalas ?? plate.priceHalalas ?? '0';
            const normType = normalizePlateType(plate.type);
            const typeLabel = normType === 'transport' ? 'نقل خاص' : normType === 'small' ? 'صغيرة' : 'خصوصي';
            const isFavorite = wishlistIds.includes(plate.id);
            const isInCart = cartIds.includes(plate.id);
            const plateLabel = `${plate.lettersAr.join(' ')} ${plate.numbers}`;
            const detailsHref = `/plates/${plate.slug}`;

            return (
              <div role="row" key={plate.id} className={`${ledger.line} ${ledger.row}`} data-ledger-row>
                <div role="cell" className={ledger.plate}>
                  <Link prefetch={false} href={detailsHref} className={ledger.plateLink} aria-label={`تفاصيل اللوحة ${plateLabel}`}>
                    <PlateVisualizer lettersAr={plate.lettersAr} lettersEn={plate.lettersEn} numbers={plate.numbers} plateType={plate.type} compact />
                  </Link>
                </div>
                <div role="cell" aria-label="نوع اللوحة" className={ledger.type}>{typeLabel}</div>
                <div role="cell" aria-label={isStore ? 'التوثيق' : 'حالة المزاد'} className={ledger.status}>
                  {isStore ? (
                    <span className={plate.verified ? ledger.verified : ledger.unverified}>
                      {plate.verified && <ShieldCheck size={14} aria-hidden="true" />}
                      {plate.verified ? 'موثّقة' : 'غير موثّقة'}
                    </span>
                  ) : (
                    <div className={ledger.auctionStatus}>
                      <span className={isLive ? ledger.verified : isUpcoming ? ledger.upcoming : ledger.unverified}>{statusText}</span>
                      {plate.verified && <span className={ledger.verified}><ShieldCheck size={14} aria-hidden="true" />موثّقة</span>}
                    </div>
                  )}
                </div>
                <div role="cell" aria-label={isStore ? 'السعر المطلوب' : 'سعر المزاد'} className={ledger.price}>
                  <span className={ledger.amount} dir="ltr">
                    <span className="font-norwester">{formatEnglishAmount(rawPrice)}</span>
                    <SarSymbol className="size-3.5 text-gold-dark shrink-0" />
                  </span>
                </div>
                <div role="cell" className={ledger.tools} aria-label={isStore ? 'حفظ ومشاركة' : 'المزايدات'}>
                  {isStore ? (
                    <div className={ledger.iconRow}>
                      <button type="button" onClick={() => onToggleFavorite?.(plate)} aria-label="المفضلة" aria-pressed={isFavorite} data-card-action="favorite" data-active={isFavorite || undefined} className="fbs-card-action-icon flex items-center justify-center">
                        <Heart size={18} className={isFavorite ? 'fill-rose-500' : ''} />
                      </button>
                      <button type="button" onClick={() => onToggleCart?.(plate)} aria-label="سلة الشراء" aria-pressed={isInCart} data-card-action="cart" data-active={isInCart || undefined} className="fbs-card-action-icon flex items-center justify-center">
                        {isInCart ? <Check size={18} strokeWidth={2.5} /> : <ShoppingCart size={18} />}
                      </button>
                      <SharePlateButton slug={plate.slug} plateLabel={plateLabel} className="fbs-card-action-icon" />
                    </div>
                  ) : (
                    <span className={ledger.bidCount}><Gavel size={14} aria-hidden="true" /><span className="font-norwester">{plate.auction?.bidCount ?? 0}</span><span className={ledger.compactLabel}>مزايدة</span></span>
                  )}
                </div>
                <div role="cell" className={ledger.action}>
                  {isStore ? (
                    <button type="button" onClick={() => onBuyNow?.(plate)} className={ledger.primary}>
                      <ShoppingBag size={15} aria-hidden="true" /><span>شراء</span>
                    </button>
                  ) : (
                    <div className={ledger.auctionActions}>
                      <SharePlateButton slug={plate.slug} plateLabel={plateLabel} className="fbs-card-action-icon" />
                      <Link prefetch={false} href={detailsHref} className={ledger.primary}>{isLive ? 'دخول المزاد' : 'التفاصيل'}</Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className={ledger.footer}>
        <span>المعروض بالجدول: <strong className="font-norwester">{plates.length}</strong> لوحة</span>
        <span>{isStore ? 'متجر اللوحات' : 'سجل المزادات'}</span>
      </div>
    </div>
  );

}

/**
 * 3. Main Catalog View Stage: Full-Width Stage Ribbon & 3-Mode View Switcher
 */
export function CatalogStage({
  plates: inventory,
  total,
  page,
  pageSize,
  clean,
  cities,
  types,
  currentPath,
  configured,
  available,
  queryPending = false,
  savedInventory,
  mode = 'auction'
}: CatalogStageProps) {
  const navigate = useCatalogNavigation();
  const searchParams = useMemo(()=>new URLSearchParams(clean),[clean]);
  const isStore = mode === 'store';

  // Keep stale LIVE rows readable without offering a bidding action after expiry.
  // Only the display changes. The server still owns the auction state.
  const [asOf, setAsOf] = useState<number | null>(null);
  useEffect(() => {
    if (isStore) return;
    const deadlines = inventory.flatMap(({ auction }) =>
      auction?.status === 'LIVE' ? [Date.parse(auction.endsAt)] : []
    );
    if (!deadlines.length) return;
    let timeout: number;
    const refresh = () => {
      const now = Date.now();
      setAsOf(now);
      const next = Math.min(...deadlines.filter(end => end > now));
      if (Number.isFinite(next)) timeout = window.setTimeout(refresh, Math.min(next - now, 2147483647));
    };
    timeout = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timeout);
  }, [inventory, isStore]);
  const plates = useMemo(() => isStore || asOf === null ? inventory : inventory.map(plate =>
    plate.auction?.status === 'LIVE' && Date.parse(plate.auction.endsAt) <= asOf
      ? { ...plate, auction: { ...plate.auction, status: 'ENDED' } }
      : plate
  ), [inventory, isStore, asOf]);

  // Normalize view mode from URL query param ('table' | 'wide' | 'grid')
  const rawView = searchParams.get('view');
  const urlMode: ViewMode =
    rawView === 'table' ? 'table' : rawView === 'wide' ? 'wide' : 'grid';

  // Local state for instant zero-latency UI response
  const viewMode = urlMode;
  const queryText = searchParams.get('q') || '';
  const [searchDraft, setSearchDraft] = useState({ queryText, value: queryText });
  if (searchDraft.queryText !== queryText) setSearchDraft({ queryText, value: queryText });
  const searchQ = searchDraft.value;
  const setSearchQ = (value: string) => setSearchDraft({ queryText, value });
  const [isFiltersOpen, setIsFiltersOpen] = useState<boolean>(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const update = () => setMobileFilters(media.matches);
    update();
    media.addEventListener('change',update);
    return () => media.removeEventListener('change',update);
  },[]);
  useDrawerFocus('catalog-filters-panel',isFiltersOpen && mobileFilters);
  useEffect(() => {
    if (!isFiltersOpen || !mobileFilters) return;
    const escape = (e:KeyboardEvent) => { if (e.key==='Escape') setIsFiltersOpen(false); };
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  },[isFiltersOpen,mobileFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (
      searchParams.get('minPrice') ||
      searchParams.get('maxPrice') ||
      searchParams.get('priceRange')
    ) {
      count++;
    }
    if (searchParams.get('lettersPattern')) count++;
    if (searchParams.get('digitsCount') || searchParams.get('numbersPattern')) count++;
    if (searchParams.get('city')) count++;
    if (searchParams.get('type')) count++;
    if (searchParams.get('featured')) count++;
    const sort = searchParams.get('sort');
    if (sort && sort !== 'newest') count++;
    return count;
  }, [searchParams]);

  // Store Wishlist & Cart state (persisted in localStorage)
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [drawerTab, setDrawerTab] = useState<'cart' | 'wishlist' | null>(null);
  const [checkoutDone, setCheckoutDone] = useState(false);
  const requestedDrawer = searchParams.get('drawer');
  const [savedReady, setSavedReady] = useState(false);
  const [lookup, setLookup] = useState<{ key: string; rows: MarketplacePlate[]; failed: boolean }>({ key: '', rows: [], failed: false });
  const [lookupRetry, setLookupRetry] = useState(0);

  useEffect(() => {
    if (!isStore) return;
    const readSavedItems = () => {
      try {
        setWishlistIds(parseSavedIds(localStorage.getItem(STORE_WISHLIST_KEY)));
        setCartIds(parseSavedIds(localStorage.getItem(STORE_CART_KEY)));
      } catch {
        // Keep browsing available when browser storage is inaccessible.
      } finally {
        setSavedReady(true);
      }
    };
    const frame = requestAnimationFrame(readSavedItems);
    window.addEventListener('storage', readSavedItems);
    window.addEventListener(STORE_UPDATE_EVENT, readSavedItems);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', readSavedItems);
      window.removeEventListener(STORE_UPDATE_EVENT, readSavedItems);
    };
  }, [isStore]);

  useEffect(() => {
    if (!isStore || (requestedDrawer !== 'cart' && requestedDrawer !== 'wishlist')) return;
    // The drawer renders in a portal, so open it only after the client mounts.
    const timer = window.setTimeout(() => {
      setCheckoutDone(false);
      setDrawerTab(requestedDrawer);
      const next = new URLSearchParams(searchParams.toString());
      next.delete('drawer');
      const query = next.toString();
      navigate(query ? `${currentPath}?${query}` : currentPath,true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentPath, isStore, requestedDrawer, navigate, searchParams]);

  useEffect(() => {
    if (!isStore) return;
    const onOpenDrawer = (e: Event) => {
      const ce = e as CustomEvent<'cart' | 'wishlist'>;
      if (ce.detail === 'cart' || ce.detail === 'wishlist') {
        setCheckoutDone(false);
        setDrawerTab(ce.detail);
      }
    };
    window.addEventListener('fbs_open_store_drawer', onOpenDrawer);
    return () => window.removeEventListener('fbs_open_store_drawer', onOpenDrawer);
  }, [isStore]);

  const toggleWishlist = (plate: MarketplacePlate) => {
    const next = wishlistIds.includes(plate.id)
      ? wishlistIds.filter((id) => id !== plate.id)
      : [...wishlistIds, plate.id];
    setWishlistIds(next);
    try {
      localStorage.setItem('fbs_store_wishlist', JSON.stringify(next));
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('fbs_store_updated'));
    } catch {}
  };

  const toggleCart = (plate: MarketplacePlate) => {
    setCheckoutDone(false);
    const next = cartIds.includes(plate.id)
      ? cartIds.filter((id) => id !== plate.id)
      : [...cartIds, plate.id];
    setCartIds(next);
    try {
      localStorage.setItem('fbs_store_cart', JSON.stringify(next));
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('fbs_store_updated'));
    } catch {}
  };

  const handleBuyNow = (plate: MarketplacePlate) => {
    setCheckoutDone(false);
    const next = cartIds.includes(plate.id) ? cartIds : [...cartIds, plate.id];
    setCartIds(next);
    try {
      localStorage.setItem('fbs_store_cart', JSON.stringify(next));
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('fbs_store_updated'));
    } catch {}
    setDrawerTab('cart');
  };

  // A catalog page is only a filtered, paginated slice. Resolve saved IDs
  // outside it against the published direct-sale inventory, not local counts.
  const missingIds = useMemo(() => {
    if (savedInventory) return [];
    const visible = new Set(plates.map(plate => plate.id));
    return [...new Set([...cartIds, ...wishlistIds])].filter(id => !visible.has(id) && isSavedPlateId(id)).sort();
  }, [plates, cartIds, wishlistIds, savedInventory]);
  const lookupKey = missingIds.join(',');
  useEffect(() => {
    if (!isStore || !lookupKey) return;
    const controller = new AbortController();
    const ids = lookupKey.split(',');
    async function resolve() {
      try {
        const rows: MarketplacePlate[] = [];
        for (let i = 0; i < ids.length; i += 48) {
          const params = new URLSearchParams({ ids: ids.slice(i, i + 48).join(',') });
          const response = await fetch(`/api/v1/store/saved?${params}`, { signal: controller.signal, cache: 'no-store' });
          if (!response.ok) throw new Error('Saved listings unavailable');
          const body = await response.json();
          if (!Array.isArray(body.data?.plates)) throw new Error('Invalid listing result');
          rows.push(...body.data.plates);
        }
        if (!controller.signal.aborted) setLookup({ key: lookupKey, rows, failed: false });
      } catch {
        if (!controller.signal.aborted) setLookup({ key: lookupKey, rows: [], failed: true });
      }
    }
    void resolve();
    return () => controller.abort();
  }, [isStore, lookupKey, lookupRetry]);
  const savedPending = !savedReady || (!!lookupKey && lookup.key !== lookupKey);
  const savedFailed = !!lookupKey && lookup.key === lookupKey && lookup.failed;
  const resolvedRows = useMemo(() => savedInventory ?? [...(lookup.key === lookupKey ? lookup.rows : []), ...plates], [lookup, lookupKey, plates, savedInventory]);
  const cartPlates = useMemo(() => savedPlates(cartIds, resolvedRows), [cartIds, resolvedRows]);
  const wishlistPlates = useMemo(() => savedPlates(wishlistIds, resolvedRows), [wishlistIds, resolvedRows]);
  useEffect(() => {
    if (!isStore) return;
    publishStoreCounts({ cart: cartPlates.length, wishlist: wishlistPlates.length, pending: savedPending || savedFailed });
  }, [isStore, cartPlates.length, wishlistPlates.length, savedPending, savedFailed]);
  useEffect(() => {
    if (!isStore) return;
    return () => publishStoreCounts({ cart: 0, wishlist: 0, pending: true });
  }, [isStore]);

  const activeSavedIds = drawerTab === 'cart' ? cartIds : wishlistIds;
  const activeSavedPlates = drawerTab === 'cart' ? cartPlates : wishlistPlates;
  const unavailableIds = savedPending || savedFailed ? [] : activeSavedIds.filter(id => !activeSavedPlates.some(plate => plate.id === id));
  function removeUnavailable() {
    const next = activeSavedIds.filter(id => !unavailableIds.includes(id));
    if (drawerTab === 'cart') setCartIds(next);
    else setWishlistIds(next);
    try {
      localStorage.setItem(drawerTab === 'cart' ? STORE_CART_KEY : STORE_WISHLIST_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORE_UPDATE_EVENT));
    } catch {}
  }

  const cartTotalHalalas = useMemo(() => {
    let sum = 0;
    for (const p of cartPlates) {
      const raw = Number(p.priceHalalas ?? p.auction?.currentPriceHalalas ?? 0);
      if (!isNaN(raw)) sum += raw;
    }
    return String(sum);
  }, [cartPlates]);

  useDrawerFocus('store-drawer', Boolean(drawerTab));
  useEffect(() => {
    if (!drawerTab) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerTab(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [drawerTab]);

  const handleSearchSubmit = (nextQ: string | null) => {
    const p = new URLSearchParams(searchParams.toString());
    if (nextQ && nextQ.trim()) {
      p.set('q', nextQ.trim());
    } else {
      p.delete('q');
    }
    p.delete('page');
    const qs = p.toString();
    navigate(qs ? `${currentPath}?${qs}` : currentPath);
  };

  const handleModeChange = (modeToSet: ViewMode) => {
    if (modeToSet === viewMode) return;

    const p = new URLSearchParams(searchParams.toString());
    if (modeToSet === 'grid') {
      p.delete('view');
    } else {
      p.set('view', modeToSet);
    }
    const qs = p.toString();
    navigate(qs ? `${currentPath}?${qs}` : currentPath,true);
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="fbs-frame fbs-catalog">
      {/* ============================================================== */}
      {/* FULL-WIDTH STAGE BAR (زر الفلاتر + بحث سريع + خيارات العرض)    */}
      {/* ============================================================== */}
      <div className="mb-5 sm:mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border border-neutral-200/90 bg-white p-2.5 sm:px-3.5 sm:py-2.5 shadow-2xs">
        {/* Right/Start Group: Filter Toggle Button (Before Search Bar) + Quick Search Input */}
        <div className="flex flex-1 max-sm:flex-col max-sm:items-stretch items-center gap-2 min-w-0">
          {/* 1. Filter Toggle Button — right BEFORE the Search Bar */}
          <button
            type="button"
            onClick={() => setIsFiltersOpen((prev) => !prev)}
            aria-expanded={isFiltersOpen}
            aria-controls="catalog-filters-panel"
            data-pf-action="toggle-filters"
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-3 sm:px-3.5 text-sm font-bold transition-all active:scale-95 shrink-0 ${
              isFiltersOpen
                ? 'border-[#14243C] bg-[#14243C] text-[#D9BB81] shadow-2xs'
                : activeFilterCount > 0
                  ? 'border-[#D9BB81] bg-[#FAF7F0] text-[#14243C] hover:bg-[#F3ECE0]'
                  : 'border-neutral-300 bg-neutral-100/90 text-[#14243C] hover:border-[#D9BB81] hover:bg-[#FAF7F0]'
            }`}
          >
            <SlidersHorizontal
              size={14}
              className={isFiltersOpen ? 'text-[#D9BB81] shrink-0' : 'text-bronze shrink-0'}
            />
            <span>الفلاتر</span>
            {activeFilterCount > 0 && (
              <span
                className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-norwester text-xs font-black leading-none ${
                  isFiltersOpen
                    ? 'bg-[#D9BB81] text-[#14243C]'
                    : 'bg-[#14243C] text-[#D9BB81]'
                }`}
              >
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* 2. Quick Search Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchSubmit(searchQ);
            }}
            className="flex flex-1 items-center gap-1 sm:gap-1.5 min-w-0 md:max-w-md min-h-11 rounded-xl border border-neutral-300 bg-neutral-100/90 focus-within:bg-white focus-within:border-neutral-500 focus-within:ring-2 focus-within:ring-neutral-200 px-1 transition-all"
          >
            <Search size={14} className="ms-1.5 sm:ms-2 text-neutral-600 shrink-0" />
            <input
              id="header-search-q"
              enterKeyHint="search"
              autoComplete="off"
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              aria-label="البحث بحروف اللوحة أو أرقامها"
              placeholder="الحروف أو الأرقام"
              className="flex-1 min-w-0 bg-transparent border-0 py-1 px-1 sm:px-1.5 text-sm font-semibold text-neutral-900 placeholder:text-neutral-600 focus:outline-none focus:ring-0"
            />
            {searchQ && (
              <button
                type="button"
                onClick={() => {
                  setSearchQ('');
                  handleSearchSubmit(null);
                }}
                className="shrink-0 p-1 rounded-lg text-neutral-600 hover:text-rose-600 hover:bg-neutral-200/60 transition-colors"
                title="مسح البحث"
              >
                <X size={13} />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-navy hover:bg-navy-surface text-white px-2.5 sm:px-3 py-1 text-sm font-bold transition-all active:scale-95 shadow-2xs"
            >
              بحث
            </button>
          </form>
        </div>

        {/* Left/End side: View Mode Toggle */}
        <div className="grid grid-cols-3 md:flex items-center gap-1 rounded-xl bg-neutral-100 p-0.5 border border-neutral-200 md:shrink-0">
          {/* Option 1: Grid */}
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => handleModeChange('grid')}
            className={`flex items-center justify-center gap-1.5 rounded-lg min-h-11 px-1 sm:px-3 py-1 text-sm font-bold whitespace-nowrap transition-all ${
              viewMode === 'grid'
                ? 'bg-[#14243C] text-[#D9BB81] shadow-2xs'
                : 'text-neutral-600 hover:text-neutral-900 hover:bg-white'
            }`}
            title="عرض شبكة"
          >
            <LayoutGrid size={13} className="shrink-0" />
            <span>شبكة</span>
          </button>

          {/* Option 2: Wide Card */}
          <button
            type="button"
            aria-pressed={viewMode === 'wide'}
            onClick={() => handleModeChange('wide')}
            className={`flex items-center justify-center gap-1.5 rounded-lg min-h-11 px-1 sm:px-3 py-1 text-sm font-bold whitespace-nowrap transition-all ${
              viewMode === 'wide'
                ? 'bg-[#14243C] text-[#D9BB81] shadow-2xs'
                : 'text-neutral-600 hover:text-neutral-900 hover:bg-white'
            }`}
            title="عرض بطاقات عريضة"
          >
            <RectangleHorizontal size={13} className="shrink-0" />
            <span className="sm:hidden">بطاقات</span>
            <span className="hidden sm:inline">بطاقات عريضة</span>
          </button>

          {/* Option 3: Table */}
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => handleModeChange('table')}
            className={`flex items-center justify-center gap-1.5 rounded-lg min-h-11 px-1 sm:px-3 py-1 text-sm font-bold whitespace-nowrap transition-all ${
              viewMode === 'table'
                ? 'bg-[#14243C] text-[#D9BB81] shadow-2xs'
                : 'text-neutral-600 hover:text-neutral-900 hover:bg-white'
            }`}
            title="عرض جدول تفصيلي"
          >
            <TableIcon size={13} className="shrink-0" />
            <span className="sm:hidden">جدول</span>
            <span className="hidden sm:inline">جدول تفصيلي</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MAIN CONTENT: 4-COLUMN DEFAULT OR STICKY FILTERS + 3-COLUMN    */}
      {/* ============================================================== */}
      <div
        className={
          isFiltersOpen && !mobileFilters
            ? 'grid gap-4 xl:gap-5 lg:grid-cols-[255px_minmax(0,1fr)] xl:grid-cols-[265px_minmax(0,1fr)] items-start'
            : 'w-full'
        }
      >
        {isFiltersOpen && (mobileFilters ? createPortal(
          <aside id="catalog-filters-panel" role="dialog" aria-modal="true" aria-label="تصفية اللوحات" className="fixed inset-0 z-[130] bg-white">
            <CatalogFilters key={catalogFilterKey(clean)} initialQuery={clean} cities={cities} types={types} currentPath={currentPath} onClose={()=>setIsFiltersOpen(false)}/>
          </aside>,document.body
        ) : (
          <aside id="catalog-filters-panel" className="lg:sticky lg:top-24 self-start min-w-0">
            <CatalogFilters key={catalogFilterKey(clean)} initialQuery={clean} cities={cities} types={types} currentPath={currentPath} onClose={()=>setIsFiltersOpen(false)}/>
          </aside>
        ))}

        {/* Results stay readable during a server request; feedback is immediate. */}
        <div className="flex flex-col min-w-0" style={{ containerType: 'inline-size' }} aria-busy={queryPending} data-catalog-results>
          <div className="mb-3 flex min-h-8 items-center justify-between text-sm font-semibold text-[#526071]" role="status">
            {queryPending ? <span className="inline-flex items-center gap-2"><span className="size-3 rounded-full border-2 border-[#d9bb81] border-t-[#14243c] motion-safe:animate-spin"/>جاري تحديث النتائج…</span> : <span>{total} لوحة</span>}
          </div>
          {plates.length ? (
            <>
              {viewMode === 'grid' && (
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 ${
                    isFiltersOpen && !mobileFilters ? 'lg:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-3 xl:grid-cols-4'
                  } gap-3 sm:gap-3.5 lg:gap-4 items-stretch`}
                >
                  {plates.map((plate, idx) => (
                    <ScrollReveal key={plate.id} className="h-full" distance={24} initialOpacity={.76} delay={(idx % 4) * 55}>
                      <PlateCard
                        plate={plate}
                        mode={mode}
                        prefetchDetails={false}
                        isFavorite={wishlistIds.includes(plate.id)}
                        isInCart={cartIds.includes(plate.id)}
                        onToggleFavorite={isStore ? toggleWishlist : undefined}
                        onToggleCart={isStore ? toggleCart : undefined}
                        onBuyNow={isStore ? handleBuyNow : undefined}
                      />
                    </ScrollReveal>
                  ))}
                </div>
              )}

              {viewMode === 'wide' && (
                <div className="space-y-4">
                  {plates.map((plate, idx) => (
                    <ScrollReveal key={plate.id} distance={24} initialOpacity={.76} delay={(idx % 3) * 45}>
                      <PlateCardWide
                        plate={plate}
                        mode={mode}
                        isFavorite={wishlistIds.includes(plate.id)}
                        isInCart={cartIds.includes(plate.id)}
                        onToggleFavorite={isStore ? toggleWishlist : undefined}
                        onToggleCart={isStore ? toggleCart : undefined}
                        onBuyNow={isStore ? handleBuyNow : undefined}
                      />
                    </ScrollReveal>
                  ))}
                </div>
              )}

              {viewMode === 'table' && (
                <div className="animate-fade-in-up">
                  <PlateTableView
                    plates={plates}
                    mode={mode}
                    wishlistIds={wishlistIds}
                    cartIds={cartIds}
                    onToggleFavorite={isStore ? toggleWishlist : undefined}
                    onToggleCart={isStore ? toggleCart : undefined}
                    onBuyNow={isStore ? handleBuyNow : undefined}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title={
                configured && !available
                  ? 'تعذر تحميل النتائج'
                  : 'لا توجد لوحات مطابقة لخيارات البحث'
              }
              description="جرّب تعديل معايير البحث أو تصفية الحروف والأرقام للاطلاع على كافة اللوحات المتاحة."
              onAction={() => {
                if (configured && !available) window.location.reload();
                else navigate(clean.view ? `${currentPath}?view=${encodeURIComponent(clean.view)}` : currentPath);
              }}
              label={configured && !available ? 'إعادة المحاولة' : 'عرض كل اللوحات'}
            />
          )}

          {/* Chiseled / Engraved Luxury Separator Line (خط فاصل محفور وأوضح بعمق ثلاثي الأبعاد) */}
          {total > 0 && (
            <div
              aria-hidden="true"
              className="mt-12 mb-7 w-full border-t border-[#C0B9A8] shadow-[0_1px_0_0_#FFFFFF]"
            />
          )}

          {/* Bottom Summary & Pagination Bar (المعروض أسفل الصفحة + أزرار التنقل الفاخرة) */}
          {total > 0 && (
            <nav
              aria-label="صفحات النتائج والمعروض"
              className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4"
            >
              {/* Right Slot (RTL Start / sm:order-1): Next Page (الصفحة التالية) */}
              <div className="order-2 flex justify-start sm:order-1">
                <PaginationControl
                  direction="next"
                  href={page < totalPages ? `?${new URLSearchParams({ ...clean, page: String(page + 1) })}` : undefined}
                />
              </div>

              {/* Center: Unified Compact Summary Card (Count + Page in one pill) */}
              <div className="order-1 col-span-2 inline-flex min-h-11 items-center justify-self-center gap-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5E2D9] px-4 py-2 pf-type-micro text-[#14243C] shadow-2xs sm:order-2 sm:col-span-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#9E7B35] shrink-0" />
                  <span className="text-neutral-600 font-semibold">المعروض:</span>
                  <strong className="font-norwester text-[#14243C] text-sm font-black tracking-tight">
                    {total}
                  </strong>
                  <span className="font-bold text-bronze">لوحة</span>
                </div>

                <span className="h-3.5 w-px bg-[#E5E2D9]" aria-hidden="true" />

                <div className="flex items-center gap-1 text-neutral-600 font-bold">
                  <span>صفحة</span>
                  <strong className="font-norwester text-[#14243C] font-black">{page}</strong>
                  <span className="text-neutral-600">من</span>
                  <strong className="font-norwester text-[#14243C] font-black">{totalPages}</strong>
                </div>
              </div>

              {/* Left Slot (RTL End / sm:order-3): Previous Page (الصفحة السابقة) */}
              <div className="order-3 flex justify-end">
                <PaginationControl
                  direction="previous"
                  href={page > 1 ? `?${new URLSearchParams({ ...clean, page: String(page - 1) })}` : undefined}
                />
              </div>
            </nav>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* STORE SLIDE-OVER DRAWER (سلة الشراء والمفضلة - للمتجر فقط)      */}
      {/* ============================================================== */}
      {isStore &&
        drawerTab &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120]"
            id="store-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={drawerTab === 'cart' ? 'سلة الشراء المباشر' : 'قائمة اللوحات المفضلة'}
          >
            {/* Backdrop Overlay */}
            <div
              className={drawer.backdrop}
              onClick={() => setDrawerTab(null)}
              aria-hidden="true"
            />

            {/* Right-Side Drawer Panel */}
            <div
              className={drawer.panel}
              dir="rtl"
            >
              {/* Drawer Header & Tabs */}
              <div className={drawer.header}>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className={drawer.headingIcon}>
                      {drawerTab === 'cart' ? <ShoppingCart size={18} /> : <Heart size={18} />}
                    </span>
                    <div>
                      <h3 className="pf-type-h3 font-bold text-[#14243C]">
                        {drawerTab === 'cart' ? 'سلة الشراء المباشر' : 'قائمة اللوحات المفضلة'}
                      </h3>
                      <p className="pf-type-micro text-[#64748B] font-medium">
                        {drawerTab === 'cart'
                          ? 'راجع اللوحات المختارة قبل الشراء'
                          : 'لوحاتك المحفوظة للرجوع إليها'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerTab(null)}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E2D9] bg-[#FAF9F6] text-slate-500 hover:text-[#14243C] transition-colors"
                    aria-label="إغلاق"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Drawer Mode Switcher */}
                <div className={drawer.tabs}>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutDone(false);
                      setDrawerTab('cart');
                    }}
                    className={drawer.tab} aria-pressed={drawerTab === 'cart'}
                  >
                    <ShoppingCart size={13} />
                    <span>سلة الشراء ({savedPending || savedFailed ? "–" : cartPlates.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutDone(false);
                      setDrawerTab('wishlist');
                    }}
                    className={drawer.tab} aria-pressed={drawerTab === 'wishlist'}
                  >
                    <Heart size={13} />
                    <span>المفضلة ({savedPending || savedFailed ? "–" : wishlistPlates.length})</span>
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className={drawer.body} aria-busy={savedPending}>
                {savedPending || savedFailed ? (
                  <div className={drawer.notice} role="status">
                    {savedFailed ? (
                      <><p>تعذّر تحديث بعض اللوحات المحفوظة.</p><button className={drawer.retry} type="button" onClick={() => { setLookup({ key: '', rows: [], failed: false }); setLookupRetry(value => value + 1); }}>إعادة المحاولة</button></>
                    ) : <p>جاري تحديث اللوحات المحفوظة…</p>}
                  </div>
                ) : null}
                {unavailableIds.length > 0 && (
                  <div className={drawer.notice}>
                    <p>بعض اللوحات المحفوظة لم تعد متاحة في المتجر.</p>
                    <button type="button" className={drawer.retry} onClick={removeUnavailable}>إزالة غير المتاح ({unavailableIds.length})</button>
                  </div>
                )}
                {checkoutDone && drawerTab === 'cart' ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3 my-6">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                      <CheckCircle2 size={28} />
                    </span>
                    <h4 className="pf-type-h3 font-bold text-[#14243C]">
                      اللوحات المختارة جاهزة للمراجعة
                    </h4>
                    <p className="pf-type-micro text-[#526071] leading-relaxed font-medium">
                      راجع تفاصيل اللوحة واتبع إجراءات التعاقد. لم يتم تسجيل طلب شراء أو حجز اللوحات بعد.
                    </p>
                  </div>
                ) : activeSavedPlates.length === 0 ? (!savedPending && !savedFailed && (
                  <div className={drawer.empty}>
                    <span className={drawer.emptyIcon}>{drawerTab === 'cart' ? <ShoppingBag size={30} strokeWidth={1.4} /> : <Heart size={30} strokeWidth={1.4} />}</span>
                    <p className="pf-type-body font-bold text-[#14243C]">
                      {drawerTab === 'cart'
                        ? 'سلة الشراء فارغة حالياً'
                        : 'لا توجد لوحات محفوظة في المفضلة'}
                    </p>
                    <p className="pf-type-micro text-[#64748B]">
                      {drawerTab === 'cart'
                        ? 'اضغط على أيقونة السلة أو زر «شراء» على أي لوحة لإضافتها.'
                        : 'اضغط على أيقونة القلب أعلى أي لوحة لحفظها في المفضلة.'}
                    </p>
                    <button type="button" className={drawer.browse} onClick={() => setDrawerTab(null)}>تصفح اللوحات <ArrowLeft size={16} /></button>
                  </div>
                )) : (
                  activeSavedPlates.map((item) => {
                    const itemPrice = item.priceHalalas ?? item.auction?.currentPriceHalalas ?? '0';
                    return (
                      <div
                        key={item.id}
                        className={drawer.item}
                      >
                        <Link
                          prefetch={false} href={`/plates/${item.slug}`}
                          onClick={() => setDrawerTab(null)}
                          className={drawer.plate}
                          aria-label={`عرض تفاصيل اللوحة ${item.lettersAr.join(' ')} ${item.numbers}`}
                        >
                          <div className="w-full max-w-[360px]">
                            <PlateVisualizer
                              lettersAr={item.lettersAr}
                              lettersEn={item.lettersEn}
                              numbers={item.numbers}
                              plateType={item.type}
                            />
                          </div>
                        </Link>

                        <div className={drawer.itemDetails}>
                          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                            <span className={drawer.type}>
                              {item.type || 'خصوصي'}
                            </span>
                            <div className="flex items-baseline gap-1 text-[#14243C]" dir="rtl">
                              <span
                                className="whitespace-nowrap font-norwester text-lg font-black text-[#14243C]"
                                dir="ltr"
                              >
                                {formatEnglishAmount(itemPrice)}
                              </span>
                              <SarSymbol className="w-3 h-3 text-[#9E7B35]" />
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {drawerTab === 'wishlist' && !cartIds.includes(item.id) && (
                              <button
                                type="button"
                                onClick={() => toggleCart(item)}
                                className={drawer.add}
                                aria-label={`إضافة إلى السلة: ${item.lettersAr.join(' ')} ${item.numbers}`}
                                title="إضافة إلى السلة"
                              >
                                + للسلة
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                drawerTab === 'cart' ? toggleCart(item) : toggleWishlist(item)
                              }
                              className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`${drawerTab === 'cart' ? 'إزالة من السلة' : 'إزالة من المفضلة'}: ${item.lettersAr.join(' ')} ${item.numbers}`}
                              title="حذف"
                            >
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Drawer Footer */}
              {drawerTab === 'cart' && cartPlates.length > 0 && !savedPending && !savedFailed && (
                <div className={drawer.footer}>
                  <div className="flex items-center justify-between">
                    <span className="pf-type-caption font-bold text-[#526071]">
                      إجمالي السعر المطلوب ({cartPlates.length} لوحة):
                    </span>
                    <div className="flex items-baseline gap-1 text-[#14243C]" dir="rtl">
                      <span
                        className="font-norwester text-xl font-black text-[#14243C]"
                        dir="ltr"
                      >
                        {formatEnglishAmount(cartTotalHalalas)}
                      </span>
                      <SarSymbol className="w-3.5 h-3.5 text-[#9E7B35]" />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pf-type-micro text-[#64748B] font-medium">
                    <Lock size={12} className="text-[#9E7B35] shrink-0" />
                    <span>راجع تفاصيل التعاقد ونقل الملكية قبل إتمام الشراء</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCheckoutDone(true)}
                      className="w-full rounded-xl bg-[#14243C] hover:bg-[#08162B] py-3 px-4 pf-type-micro font-bold text-white shadow-sm flex items-center justify-center gap-1.5 transition-all"
                    >
                      <ShoppingBag size={14} className="text-[#D9BB81]" />
                      <span>مراجعة الشراء</span>
                    </button>
                    <Link
                      prefetch={false} href={`/plates/${cartPlates[0].slug}`}
                      onClick={() => setDrawerTab(null)}
                      className="w-full rounded-xl border border-[#D9BB81] bg-white hover:bg-[#FAF7F0] py-3 px-4 pf-type-micro font-bold text-[#14243C] flex items-center justify-center gap-1.5 transition-all"
                    >
                      <span>صفحة اللوحة والتعاقد</span>
                      <ArrowLeft size={13} className="text-[#9E7B35]" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
