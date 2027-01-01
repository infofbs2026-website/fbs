'use client';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, ShoppingBag } from 'lucide-react';
import detail from './plate-detail.module.css';

const WISHLIST_KEY = 'fbs_store_wishlist';
const CART_KEY = 'fbs_store_cart';
const EMPTY_IDS = '[]';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener('fbs_store_updated', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener('fbs_store_updated', onChange);
  };
}

function readIds(key: string) {
  const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? EMPTY_IDS);
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string')) {
    throw new Error('Invalid saved store data');
  }
  return value as string[];
}

function favoriteSnapshot(plateId: string) {
  try {
    return readIds(WISHLIST_KEY).includes(plateId);
  } catch {
    return false;
  }
}

export function StorePlateActions({ plateId }: { plateId: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const isFavorite = useSyncExternalStore(
    subscribe,
    () => favoriteSnapshot(plateId),
    () => false,
  );

  function updateStore(key: string, toggle: boolean) {
    try {
      const ids = readIds(key);
      const next = ids.includes(plateId)
        ? toggle ? ids.filter((id) => id !== plateId) : ids
        : [...ids, plateId];
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event('fbs_store_updated'));
      setError('');
      return true;
    } catch {
      setError('تعذّر حفظ اختيارك. يرجى المحاولة مرة أخرى.');
      return false;
    }
  }

  return (
    <div className={detail.actionContainer}>
      <div className={detail.actionRow} data-plate-price-actions>
        <button
          type="button"
          onClick={() => {
            if (updateStore(CART_KEY, false)) router.push('/plates?drawer=cart');
          }}
          className="btn btn-gold w-full font-bold"
          aria-label="الشراء المباشر"
        >
          <ShoppingBag size={17} />
          <span className={detail.full}>الشراء المباشر</span><span className={detail.short} aria-hidden="true">شراء مباشر</span>
        </button>
        <button
          type="button"
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'محفوظة في المفضلة' : 'حفظ في المفضلة'}
          onClick={() => updateStore(WISHLIST_KEY, true)}
          className="btn btn-outline w-full font-bold"
        >
          <Heart size={17} className={isFavorite ? 'fill-rose-500 text-rose-500' : 'text-gold-accent'} />
          <span className={detail.full}>{isFavorite ? 'محفوظة في المفضلة' : 'حفظ في المفضلة'}</span><span className={detail.short} aria-hidden="true">{isFavorite ? 'محفوظة' : 'المفضلة'}</span>
        </button>
      </div>
      {error ? <p role="alert" className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
