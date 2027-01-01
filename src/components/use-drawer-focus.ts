'use client';

import { useEffect } from 'react';

export function useDrawerFocus(id: string, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const panel = document.getElementById(id);
    if (!panel) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const controls = Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'
      )).filter(el => el.tabIndex >= 0 && el.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      if (!panel.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    panel.querySelector('button')?.focus({ preventScroll: true });
    document.addEventListener('keydown', onTab);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onTab);
      trigger?.focus({ preventScroll: true });
    };
  }, [open, id]);
}
