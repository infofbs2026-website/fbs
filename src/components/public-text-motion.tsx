'use client';

import { useEffect } from 'react';

// One observer for the public editorial layer. No hidden SSR text,
// no per-character Arabic splitting, and no animation on ticking data.
export function PublicTextMotion({ pathname }: { pathname: string }) {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    const selector = 'main h1, main h2, main h3, main p, footer h3, footer p, footer li, footer [data-fbs-contact]';
    const excluded = '#hero-content-column, #hero-auction-card, [data-catalog-hero], article, form, table, [role="timer"], [aria-live], [data-pf-audit], [aria-hidden="true"]';
    const targets = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || reduced.matches) return;
        const element = entry.target as HTMLElement;
        element.dataset.fbsEditorialMotion = 'entered';
        observer.unobserve(element);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

    function register(root: ParentNode) {
      const descendants = Array.from(root.querySelectorAll<HTMLElement>(selector));
      const elements = root instanceof HTMLElement && root.matches(selector) ? [root, ...descendants] : descendants;
      elements.forEach(element => {
        if (targets.has(element) || element.closest(excluded)) return;
        targets.add(element);
        observer.observe(element);
      });
    }
    register(document);
    // Route transitions may insert the final content after the shared footer.
    // Register only when element children are added; no animation replay on text ticks.
    const mutation = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof HTMLElement && !node.closest(excluded)) register(node);
        }
      }
    });
    const main = document.querySelector('main');
    if (main) mutation.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutation.disconnect();
      targets.forEach(element => delete element.dataset.fbsEditorialMotion);
    };
  }, [pathname]);

  return null;
}
