import { getMarketplace } from '@/modules/marketplace/service';
import { isSavedPlateId } from '@/modules/marketplace/saved-store';
import { success, failure } from '@/lib/api';
import { DomainError } from '@/lib/errors';

export async function GET(request: Request) {
  const ids = [...new Set((new URL(request.url).searchParams.get('ids') ?? '').split(',').filter(Boolean))];
  if (ids.length < 1 || ids.length > 48 || !ids.every(isSavedPlateId)) {
    return failure(new DomainError('INVALID_INPUT'));
  }
  const result = await getMarketplace({ auctionStatus: 'DIRECT', pageSize: 48 }, ids);
  if (!result.available) return failure(new DomainError('SYSTEM_DEGRADED', undefined, {}, 503));
  return success({ plates: result.plates });
}
