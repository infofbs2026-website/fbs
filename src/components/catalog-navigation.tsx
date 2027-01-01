'use client';

import Link from 'next/link';
import { createContext, useContext, type ComponentProps } from 'react';
import { usePathname } from 'next/navigation';

type Navigation = (href: string, replace?: boolean) => void;
export const CatalogNavigation = createContext<Navigation | null>(null);
export function useCatalogNavigation() {
  const navigate = useContext(CatalogNavigation);
  if (!navigate) throw new Error('Missing catalog navigation');
  return navigate;
}

export function CatalogQueryLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const navigate = useContext(CatalogNavigation);
  const pathname = usePathname();
  const intercept: React.MouseEventHandler<HTMLAnchorElement> = event => {
    onClick?.(event);
    if (!navigate || event.defaultPrevented || typeof href !== 'string' || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === '_blank') return;
    const next = new URL(href, window.location.href);
    if (next.origin !== window.location.origin || next.pathname !== window.location.pathname) return;
    event.preventDefault();
    navigate(href);
  };
  // Same-page catalog links must not schedule a server prefetch.
  if (typeof href === 'string' && (href.startsWith('?') || href.split('?')[0] === pathname)) {
    const { prefetch: _prefetch, replace: _replace, scroll: _scroll, ...anchorProps } = props;
    return <a {...anchorProps} href={href} onClick={intercept}/>;
  }
  return <Link {...props} href={href} prefetch={false} onClick={intercept}/>;
}
