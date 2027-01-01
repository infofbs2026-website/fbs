'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';
import styles from './floating-site-actions.module.css';

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M20.5 11.7a8.3 8.3 0 0 1-12.3 7.3l-4.7 1.5 1.45-4.6A8.3 8.3 0 1 1 20.5 11.7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.078 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.413-.074-.124-.272-.198-.57-.347Z"
        fill="currentColor"
        transform="translate(1.8 1.8) scale(.82)"
      />
    </svg>
  );
}

type Props = {
  placement: 'home' | 'catalog';
  whatsappNumber: string;
};

export function FloatingSiteActions({ placement, whatsappNumber }: Props) {
  const actions = useRef<HTMLElement>(null);
  const number = whatsappNumber.replace(/\D/g, '');
  const home = placement === 'home';

  // Desktop tabs live in the page margins. On phones the page itself carries
  // them out of view, so no scroll listener or tap-target sampling is needed.
  useEffect(() => {
    const bar = actions.current;
    if (!bar || !('IntersectionObserver' in window)) return;
    const hero = home ? bar.closest('section') : null;
    const contact = document.querySelector('[aria-labelledby="seller-title"]');
    const footer = document.querySelector('footer');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const key = entry.target === hero ? 'data-past-hero'
          : entry.target === footer ? 'data-at-footer' : 'data-at-contact';
        bar.toggleAttribute(key, entry.target === hero ? !entry.isIntersecting : entry.isIntersecting);
      }
    });
    if (hero) observer.observe(hero);
    if (contact) observer.observe(contact);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, [home]);

  if (!home && !number) return null;

  return (
    <nav ref={actions} className={styles.actions} data-placement={placement} aria-label="روابط سريعة">
      {number && (
        <a
          className={`${styles.action} ${styles.whatsapp}`}
          href={`https://wa.me/${number}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="واتساب، تواصل مع FBS في نافذة جديدة"
          data-floating-action="whatsapp"
        >
          <span className={styles.label}>واتساب</span>
          <span className={styles.icon}><WhatsAppIcon /></span>
        </a>
      )}
      {home && (
        <Link
          className={`${styles.action} ${styles.store}`}
          href="/plates"
          aria-label="المتجر، تصفح اللوحات"
          data-floating-action="store"
        >
          <span className={styles.icon}><Store aria-hidden="true" strokeWidth={1.8} /></span>
          <span className={styles.label}>المتجر</span>
        </Link>
      )}
    </nav>
  );
}
