import type { BadDetailPool } from '../services/interfaces/bad-detail.interface';
import { isOlderThanOneMonth } from './date.util';

/** The status worth showing. «geöffnet» next to a reading from last season says nothing about today. */
export function poolStatus(pool: Pick<BadDetailPool, 'status' | 'date'>): string | null {
  if (pool.status === 'geöffnet' && isOlderThanOneMonth(pool.date)) return null;
  return pool.status || null;
}
