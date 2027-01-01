'use client';

import { Heart, ShoppingBag } from 'lucide-react';
import { useStoreCounts } from './store-saved-counts';
import styles from './catalog-hero.module.css';

export function StoreHeaderActions() {
  const counts = useStoreCounts();
  return (
    <div className={styles.actions} role="group" aria-label="السلة والمفضلة" aria-busy={counts.pending}>
      {([
        { tab: 'wishlist', label: 'المفضلة', icon: Heart, count: counts.wishlist },
        { tab: 'cart', label: 'سلة الشراء', icon: ShoppingBag, count: counts.cart },
      ] as const).map(({ tab, label, icon: Icon, count }) => (
        <button
          key={tab}
          type="button"
          className={styles.action}
          title={label}
          aria-label={counts.pending ? label : `${label}: ${count}`}
          aria-haspopup="dialog"
          data-store-action={tab}
          data-active={count > 0}
          onClick={() => window.dispatchEvent(new CustomEvent('fbs_open_store_drawer', { detail: tab }))}
        >
          <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
          <span className={styles.count} dir="ltr" aria-hidden="true">{counts.pending ? '–' : count > 99 ? '99+' : count}</span>
        </button>
      ))}
    </div>
  );
}
