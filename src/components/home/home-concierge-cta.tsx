import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/site-settings-types';

export function HomeConciergeCta({ siteSettings }: { siteSettings?: SiteSettings }) {
  const settings = siteSettings ?? DEFAULT_SITE_SETTINGS;
  const cleanWa = settings.whatsappNumber.replace(/[^0-9]/g, '') || DEFAULT_SITE_SETTINGS.whatsappNumber;
  const title = settings.conciergeTitle.trim();
  const description = settings.conciergeSubtitle.trim();

  return (
    <section className="bg-navy-surface text-white" aria-labelledby="seller-title">
      <div className="fbs-frame flex flex-wrap items-center justify-between gap-6 py-12 sm:py-16">
        <div className="max-w-xl">
          <h2 id="seller-title" className="pf-type-h2 font-bold">
            {title && title !== DEFAULT_SITE_SETTINGS.conciergeTitle ? title : 'هل ترغب في بيع لوحتك؟'}
          </h2>
          <p className="pf-type-body mt-2 text-slate-200">
            {description && description !== DEFAULT_SITE_SETTINGS.conciergeSubtitle
              ? description : 'أرسل بيانات اللوحة لعرضها في المزاد أو تواصل مع فريق فارس بن سعود'}
          </p>
          <Link className="fbs-text-link mt-2 text-gold-light" href="/about">عن فارس بن سعود <ArrowLeft size={16} /></Link>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <Link href="/sell-your-plate" className="btn btn-gold grow">
            اعرض لوحتك <ArrowLeft size={16} />
          </Link>
          <a href={`https://wa.me/${cleanWa}`} target="_blank" rel="noopener noreferrer" className="btn grow border border-white/60 hover:bg-white/10">
            <MessageSquare size={16} /> تواصل عبر واتساب
          </a>
        </div>
      </div>
    </section>
  );
}
