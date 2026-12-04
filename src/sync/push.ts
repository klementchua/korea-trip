import { db } from '../db/db';
import type { OutboxOp } from '../types';
import { BUCKET, supabase } from './supabase';

const photoPath = (id: string) => `${id}.jpg`;
const thumbPath = (id: string) => `${id}_t.jpg`;

async function pushPhoto(photoId: string): Promise<boolean> {
  const sb = supabase!;
  const photo = await db.photos.get(photoId);
  if (!photo) return true;
  const stamp = photo.updatedAt;

  if (photo.deleted) {
    // files first: the storage policy checks the row is still yours
    const removed = await sb.storage.from(BUCKET).remove([photoPath(photo.id), thumbPath(photo.id)]);
    if (removed.error) throw removed.error;
    const { error } = await sb.from('photos').delete().eq('id', photo.id);
    if (error) throw error;
    await db.photos.delete(photo.id);
    return true;
  }

  if (!photo.uploaded) {
    if (!photo.full || !photo.thumb) return true; // nothing to upload, drop op
    const opts = { upsert: true, contentType: 'image/jpeg' };
    const a = await sb.storage.from(BUCKET).upload(photoPath(photo.id), photo.full, opts);
    if (a.error) throw a.error;
    const b = await sb.storage.from(BUCKET).upload(thumbPath(photo.id), photo.thumb, opts);
    if (b.error) throw b.error;
  }

  const { error } = await sb.from('photos').upsert({
    id: photo.id,
    kind: photo.kind,
    ref_id: photo.refId,
    path: photoPath(photo.id),
    thumb_path: thumbPath(photo.id),
    caption: photo.caption ?? null,
    taken_by: photo.takenBy ?? null,
    eaters: photo.eaters ?? [],
    deleted: false,
    created_at: photo.createdAt,
  });
  if (error) throw error;

  await db.photos.update(photo.id, { uploaded: true });
  const after = await db.photos.get(photo.id);
  return !after || after.updatedAt === stamp; // edited meanwhile: keep op for another round
}

async function pushDish(dishId: string): Promise<boolean> {
  const dish = await db.customDishes.get(dishId);
  if (!dish) return true;
  const stamp = dish.updatedAt;
  const { error } = await supabase!.from('custom_dishes').upsert({
    id: dish.id,
    name_en: dish.nameEn,
    name_ko: dish.nameKo,
    description: dish.description,
    art_id: dish.artId,
    created_by: dish.createdBy ?? null,
    deleted: dish.deleted,
    created_at: dish.createdAt,
  });
  if (error) throw error;
  const after = await db.customDishes.get(dish.id);
  return !after || after.updatedAt === stamp;
}

async function pushSpot(spotId: string): Promise<boolean> {
  const spot = await db.customSpots.get(spotId);
  if (!spot) return true;
  const stamp = spot.updatedAt;
  const { error } = await supabase!.from('custom_spots').upsert({
    id: spot.id,
    city_id: spot.cityId,
    name: spot.name,
    name_ko: spot.nameKo,
    blurb: spot.blurb,
    icon: spot.icon,
    lat: spot.lat,
    lng: spot.lng,
    created_by: spot.createdBy ?? null,
    deleted: spot.deleted,
    created_at: spot.createdAt,
  });
  if (error) throw error;
  const after = await db.customSpots.get(spot.id);
  return !after || after.updatedAt === stamp;
}

function pushOp(op: OutboxOp): Promise<boolean> {
  if (op.type === 'upsertDish') return pushDish(op.dishId);
  if (op.type === 'upsertSpot') return pushSpot(op.spotId);
  return pushPhoto(op.photoId);
}

/** Drains the outbox in order. Throws on the first failure; caller classifies it. */
export async function pushOutbox(): Promise<void> {
  for (let guard = 0; guard < 500; guard++) {
    const op = await db.outbox.orderBy('seq').first();
    if (!op) return;
    const done = await pushOp(op);
    if (done) {
      await db.outbox.delete(op.seq!);
    } else {
      // edited during push: move to the back so a failing op can't spin forever
      await db.outbox.delete(op.seq!);
      await db.outbox.add({ ...op, seq: undefined });
    }
  }
}
