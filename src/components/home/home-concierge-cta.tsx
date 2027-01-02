import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/site-settings-types';
import styles from './home-concierge-cta.module.css';
import { ScrollReveal } from '@/components/home-motion';

function SellerCopy({ text }: { text: string }) {
  // Preserve custom copy and show the gold wordmark in place of either brand name.
  return text.split(/(فارس بن سعود|\bFBS\b)/i).map((part, index) =>
    part === 'فارس بن سعود' || part.toUpperCase() === 'FBS' ? (
      <bdi key={index} dir="ltr" className={styles.wordmark}>
        <span className="sr-only">FBS</span>
        <svg aria-hidden="true" viewBox="250 490 1200 364" width="44" height="14">
          <image href="/brand/X12.svg" width="1897" height="981" />
        </svg>
      </bdi>
    ) : part
  );
}

export function HomeConciergeCta({ siteSettings }: { siteSettings?: SiteSettings }) {
  const settings = siteSettings ?? DEFAULT_SITE_SETTINGS;
  const cleanWa = settings.whatsappNumber.replace(/[^0-9]/g, '') || DEFAULT_SITE_SETTINGS.whatsappNumber;
  const title = settings.conciergeTitle.trim();
  const description = settings.conciergeSubtitle.trim();

  return (
    <section className={`fbs-seller text-white ${styles.banner}`} aria-labelledby="seller-title">
      <div className="fbs-frame">
        <ScrollReveal className={styles.content} distance={22} initialOpacity={.84}>
          <h2 id="seller-title" className="pf-type-h2 font-bold">
            <SellerCopy text={title && title !== DEFAULT_SITE_SETTINGS.conciergeTitle ? title : 'هل ترغب في بيع لوحتك؟'} />
          </h2>
          <div className={styles.meta}>
            <p className={`pf-type-body text-slate-100 ${styles.sellerCopy}`}>
              <SellerCopy text={description && description !== DEFAULT_SITE_SETTINGS.conciergeSubtitle
                ? description : 'اعرض لوحتك مع فريق FBS'} />
            </p>
            <Link className={`fbs-text-link text-gold-light ${styles.aboutLink}`} href="/about">
              <span>عن <bdi dir="ltr">FBS</bdi></span> <ArrowLeft size={16} />
            </Link>
          </div>
          <div className={styles.actions}>
            <Link href="/sell-your-plate" className="btn btn-gold">
              اعرض لوحتك <ArrowLeft size={16} />
            </Link>
            <a href={`https://wa.me/${cleanWa}`} target="_blank" rel="noopener noreferrer" className="btn border border-white/50 bg-navy/70 hover:bg-navy-light">
              <MessageSquare size={16} /> تواصل عبر واتساب
            </a>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
