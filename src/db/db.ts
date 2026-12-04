import Dexie, { type EntityTable } from 'dexie';
import { canonicalPlayer } from '../data/players';
import type { CustomDish, CustomSpot, OutboxOp, Photo, PlayerId } from '../types';

export interface MetaRow {
  key: string;
  value: unknown;
}

export const db = new Dexie('korea-dex') as Dexie & {
  photos: EntityTable<Photo, 'id'>;
  customDishes: EntityTable<CustomDish, 'id'>;
  customSpots: EntityTable<CustomSpot, 'id'>;
  outbox: EntityTable<OutboxOp, 'seq'>;
  meta: EntityTable<MetaRow, 'key'>;
};

db.version(1).stores({
  dexEntries: 'dishId',
  photos: 'id, [kind+refId]',
  outbox: '++seq',
  meta: 'key',
});

// dishes are now discovered through their photos, so the old per-dish entries are gone
db.version(2)
  .stores({ dexEntries: null })
  .upgrade((tx) => tx.table('outbox').filter((o: { type: string }) => o.type !== 'upsertPhoto').delete());

db.version(3).upgrade(async (tx) => {
  await tx.table('photos').toCollection().modify((photo: Photo) => {
    if (photo.takenBy) photo.takenBy = canonicalPlayer(photo.takenBy);
    if (photo.eaters) photo.eaters = photo.eaters.map((e) => canonicalPlayer(e));
  });
  const player = await tx.table('meta').get('player');
  if (player && typeof player.value === 'string') {
    await tx.table('meta').put({ key: 'player', value: canonicalPlayer(player.value as PlayerId) });
  }
});

db.version(4).stores({ customDishes: 'id' });
db.version(5).stores({ customSpots: 'id' });

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

/** Adds an outbox op unless an equivalent one is already pending (push always reads the current row). */
function sameOp(a: OutboxOp, b: OutboxOp): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'upsertPhoto' && b.type === 'upsertPhoto') return a.photoId === b.photoId;
  if (a.type === 'upsertDish' && b.type === 'upsertDish') return a.dishId === b.dishId;
  if (a.type === 'upsertSpot' && b.type === 'upsertSpot') return a.spotId === b.spotId;
  return false;
}

export async function enqueue(op: OutboxOp): Promise<void> {
  const pending = await db.outbox.filter((o) => sameOp(o, op)).count();
  if (pending === 0) await db.outbox.add(op);
}
