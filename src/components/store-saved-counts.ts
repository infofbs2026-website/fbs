'use client';

import { useSyncExternalStore } from 'react';

type Counts = { cart: number; wishlist: number; pending: boolean };
const initial: Counts = { cart: 0, wishlist: 0, pending: true };
let current = initial;
const listeners = new Set<() => void>();

export function publishStoreCounts(next: Counts) {
  if (current.cart === next.cart && current.wishlist === next.wishlist && current.pending === next.pending) return;
  current = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useStoreCounts() {
  return useSyncExternalStore(subscribe, () => current, () => initial);
}
