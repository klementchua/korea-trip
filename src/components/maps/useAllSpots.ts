import { useLiveQuery } from 'dexie-react-hooks';
import { SPOTS } from '../../data/spots';
import { db } from '../../db/db';
import type { Spot } from '../../types';

/** Built-in spots plus places added on the trip, not including deleted ones. */
export function useAllSpots(): Spot[] {
  const custom = useLiveQuery(async () => {
    const rows = await db.customSpots.toArray();
    return rows.filter((s) => !s.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, []);
  return [...SPOTS, ...(custom ?? [])];
}
