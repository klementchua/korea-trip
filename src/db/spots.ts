import type { CityId, CustomSpot, PlayerId, SpotIconId } from '../types';
import { db, enqueue, getMeta } from './db';

export async function addCustomSpot(input: {
  cityId: CityId;
  name: string;
  nameKo: string;
  blurb: string;
  icon: SpotIconId;
  lat: number;
  lng: number;
}): Promise<CustomSpot> {
  const now = new Date().toISOString();
  const spot: CustomSpot = {
    id: `spot-${crypto.randomUUID()}`,
    cityId: input.cityId,
    name: input.name.trim(),
    nameKo: input.nameKo.trim(),
    blurb: input.blurb.trim(),
    icon: input.icon,
    lat: input.lat,
    lng: input.lng,
    custom: true,
    createdBy: await getMeta<PlayerId>('player'),
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.transaction('rw', db.customSpots, db.outbox, async () => {
    await db.customSpots.add(spot);
    await enqueue({ type: 'upsertSpot', spotId: spot.id });
  });
  return spot;
}

/** Only the person who added it. The row stays (flagged) so the other phones drop it. */
export async function deleteCustomSpot(id: string): Promise<void> {
  const spot = await db.customSpots.get(id);
  const me = await getMeta<PlayerId>('player');
  if (!spot || spot.deleted || !me || spot.createdBy !== me) return;
  await db.transaction('rw', db.customSpots, db.outbox, async () => {
    await db.customSpots.update(id, { deleted: true, updatedAt: new Date().toISOString() });
    await enqueue({ type: 'upsertSpot', spotId: id });
  });
}
