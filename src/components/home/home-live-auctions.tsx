import { normalizePlateType } from '@/lib/plate-data';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { FbsStageWatermark, PlateVisualizer } from '@/components/ui';
import { SarSymbol } from '@/components/sar-symbol';
import type { MarketplacePlate } from '@/modules/marketplace/types';
import { ScrollReveal } from '@/components/home-motion';
import { SharePlateButton } from '@/components/share-plate-button';

function StorePreview({ plate }: { plate: MarketplacePlate }) {
  const price = plate.priceHalalas ?? plate.auction?.currentPriceHalalas;
  const hasPrice = price != null && price !== '' && Number.isFinite(Number(price));
  const type = { transport: 'نقل خاص', small: 'صغيرة', private: 'خصوصي' }[normalizePlateType(plate.type)];

  return (
    <article className="group relative h-full rounded-xl border border-line bg-white p-3 transition-colors hover:border-bronze sm:p-4" data-fbs-home-plate>
      <Link href={`/plates/${plate.slug}`} className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze">
        <span className="sr-only">لوحة {plate.lettersAr.join(' ')} {plate.numbers}</span>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-1 text-sm text-ink-soft">
        <span>{type}</span>
        <SharePlateButton slug={plate.slug} plateLabel={`${plate.lettersAr.join(' ')} ${plate.numbers}`} size="md" className="fbs-home-share relative z-20" />
      </div>
      <div className="fbs-plate-stage">
        <FbsStageWatermark />
        <PlateVisualizer
          lettersAr={plate.lettersAr}
          lettersEn={plate.lettersEn}
          numbers={plate.numbers}
          plateType={plate.type}
          className="relative z-10 motion-safe:transition-transform motion-safe:group-hover:scale-[1.02]"
          compact
        />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-1">
        <div>
          <span className="block text-sm text-ink-soft">{hasPrice ? 'السعر المطلوب' : 'تفاصيل اللوحة'}</span>
          {hasPrice && (
            <div className="mt-1 flex items-center gap-1 font-norwester text-lg leading-tight">
              <bdi dir="ltr">{Math.round(Number(price) / 100).toLocaleString('en-US')}</bdi>
              <SarSymbol className="size-4 text-bronze" ariaHidden={false} />
            </div>
          )}
        </div>
        <ArrowLeft size={18} className="mb-1 text-bronze motion-safe:transition-transform motion-safe:group-hover:-translate-x-1" />
      </div>
    </article>
  );
}

export function HomeLiveAuctions({ liveAuctions }: { liveAuctions: MarketplacePlate[] }) {
  if (!liveAuctions.length) return null;

  return (
    <section className="fbs-section bg-warm-ivory" aria-labelledby="direct-sale">
      <div className="fbs-frame grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <ScrollReveal distance={16}>
          <h2 id="direct-sale" className="pf-type-h2 font-bold">لوحات للبيع المباشر</h2>
          <p className="pf-type-body mt-2 text-ink-soft">قارن الأسعار واختر لوحتك دون انتظار انتهاء مزاد</p>
        </ScrollReveal>
        <Link href="/plates" className="fbs-text-link max-sm:row-start-3 max-sm:justify-self-center">
          تصفّح المتجر <ArrowLeft size={18} />
        </Link>
        <ul className="col-span-full grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {liveAuctions.slice(0, 8).map((plate, index) => (
            <li key={plate.id}>
              <ScrollReveal className="h-full" distance={24} initialOpacity={.76} delay={(index % 4) * 55}>
                <StorePreview plate={plate} />
              </ScrollReveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
