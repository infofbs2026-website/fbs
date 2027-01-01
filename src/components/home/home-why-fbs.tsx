import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { ScrollReveal } from '@/components/home-motion';

export function HomeWhyFbs() {
  return (
    <section className="border-y border-line bg-warm-ivory" aria-labelledby="plate-search-title">
      <ScrollReveal className="fbs-frame flex flex-wrap items-center justify-between gap-4 py-8 sm:py-12" distance={16}>
        <div>
          <h2 id="plate-search-title" className="pf-type-h2 font-bold">في بالك رقم أو حروف معيّنة؟</h2>
          <p className="pf-type-body mt-2 text-ink-soft">ابحث بحروف اللوحة أو أرقامها وشاهد اللوحات المطابقة</p>
        </div>
        <Link href="/plates/search" className="btn btn-navy w-full sm:w-auto">
          <Search size={18} /> ابحث عن لوحة <ArrowLeft size={16} />
        </Link>
      </ScrollReveal>
    </section>
  );
}
