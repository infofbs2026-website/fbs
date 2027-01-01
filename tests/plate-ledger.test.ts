import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PlateTableView } from '@/components/catalog-views';
import { fallbackPlates } from '@/modules/marketplace/mock-data';

describe('responsive plate ledger', () => {
  it('keeps a single row and working controls for every store listing, with truthful verification', () => {
    const plate = fallbackPlates.find(item => !item.auction)!;
    const html = renderToStaticMarkup(createElement(PlateTableView, { mode: 'store', plates: [{ ...plate, verified: false }], wishlistIds: [plate.id] }));
    expect(html).toContain('role="table"');
    expect(html.match(/data-ledger-row/g)).toHaveLength(1);
    expect(html).toContain('غير موثّقة');
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/data-card-action=/g)).toHaveLength(3);
    expect(html).toContain(`href="/plates/${plate.slug}"`);
    expect(html).not.toContain('min-w-[820px]');
  });

  it('preserves the auction status, count and detail link in the ledger', () => {
    const plate = fallbackPlates.find(item => item.auction)!;
    const html = renderToStaticMarkup(createElement(PlateTableView, { plates: [plate] }));
    expect(html).toContain('حالة المزاد');
    expect(html).toContain('المزايدات');
    expect(html).toContain(`href="/plates/${plate.slug}"`);
    expect(html).toContain('مشاركة رابط اللوحة');
  });
});
