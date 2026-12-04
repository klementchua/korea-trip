import { canonicalPlayer } from '../data/players';
import { db, enqueue, getMeta, setMeta } from '../db/db';
import type { CityId, CustomDish, CustomSpot, PlayerId, Photo, SpotIconId } from '../types';
import { BUCKET, supabase } from './supabase';

interface PhotoRow {
  id: string;
  kind: 'dish' | 'spot';
  ref_id: string;
  path: string;
  thumb_path: string;
  caption: string | null;
  taken_by: string | null;
  eaters: string[];
  deleted: boolean;
  created_at: string;
  updated_at: string;
}

const PAGE = 500;
/** servers stamp updated_at with transaction start time, so overlap the window a little */
const OVERLAP_MS = 15_000;

interface DeletionRow {
  id: string;
  taken_by: string | null;
  deleted_at: string;
}

interface DishRow {
  id: string;
  name_en: string;
  name_ko: string;
  description: string;
  art_id: string;
  created_by: string | null;
  deleted: boolean;
  created_at: string;
  updated_at: string;
}

interface SpotRow {
  id: string;
  city_id: CityId;
  name: string;
  name_ko: string;
  blurb: string;
  icon: SpotIconId;
  lat: number;
  lng: number;
  created_by: string | null;
  deleted: boolean;
  created_at: string;
  updated_at: string;
}

async function fetchAll<T extends { updated_at: string }>(
  table: 'photos' | 'custom_dishes' | 'custom_spots',
  since: string,
): Promise<T[]> {
  const sb = supabase!;
  const out: T[] = [];
  let from = since;
  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select('*')
      .gt('updated_at', from)
      .order('updated_at', { ascending: true })
      .limit(PAGE);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
    from = rows[rows.length - 1].updated_at;
  }
}

async function fetchDeletions(since: string): Promise<DeletionRow[]> {
  const sb = supabase!;
  const out: DeletionRow[] = [];
  let from = since;
  for (;;) {
    const { data, error } = await sb
      .from('photo_deletions')
      .select('id, taken_by, deleted_at')
      .gt('deleted_at', from)
      .order('deleted_at', { ascending: true })
      .limit(PAGE);
    if (error) throw error;
    const rows = (data ?? []) as DeletionRow[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
    from = rows[rows.length - 1].deleted_at;
  }
}

export async function pullDelta(): Promise<void> {
  const cursor = (await getMeta<string>('cursor')) ?? '1970-01-01T00:00:00Z';
  const since = new Date(Math.max(0, new Date(cursor).getTime() - OVERLAP_MS)).toISOString();

  const [photoRows, deletions, dishRows, spotRows] = await Promise.all([
    fetchAll<PhotoRow>('photos', since),
    fetchDeletions(since),
    fetchAll<DishRow>('custom_dishes', since),
    fetchAll<SpotRow>('custom_spots', since),
  ]);
  const me = await getMeta<PlayerId>('player');

  await db.transaction('rw', db.photos, db.customDishes, db.customSpots, db.outbox, async () => {
    const pending = await db.outbox.toArray();
    const pendingPhotos = new Set(pending.flatMap((o) => (o.type === 'upsertPhoto' ? [o.photoId] : [])));
    const pendingDishes = new Set(pending.flatMap((o) => (o.type === 'upsertDish' ? [o.dishId] : [])));
    const pendingSpots = new Set(pending.flatMap((o) => (o.type === 'upsertSpot' ? [o.spotId] : [])));

    const photos: Photo[] = [];
    for (const r of photoRows) {
      if (pendingPhotos.has(r.id)) continue;
      const takenBy = r.taken_by ? canonicalPlayer(r.taken_by as PlayerId) : undefined;
      // an older client only flipped the flag; the taker's phone finishes the real delete
      if (r.deleted) {
        if (takenBy && takenBy === me) {
          await db.photos.put({
            id: r.id,
            kind: r.kind,
            refId: r.ref_id,
            caption: r.caption ?? undefined,
            takenBy,
            eaters: (r.eaters ?? []).map((e) => canonicalPlayer(e as PlayerId)),
            deleted: true,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
            uploaded: true,
          });
          await enqueue({ type: 'upsertPhoto', photoId: r.id });
        } else {
          await db.photos.delete(r.id);
        }
        continue;
      }
      const prev = await db.photos.get(r.id);
      photos.push({
        id: r.id,
        kind: r.kind,
        refId: r.ref_id,
        caption: r.caption ?? undefined,
        takenBy,
        eaters: (r.eaters ?? []).map((e) => canonicalPlayer(e as PlayerId)),
        deleted: false,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        uploaded: true,
        thumb: prev?.thumb,
        full: prev?.full,
      });
    }
    await db.photos.bulkPut(photos);

    for (const d of deletions) {
      if (pendingPhotos.has(d.id)) continue;
      await db.photos.delete(d.id);
    }

    const dishes: CustomDish[] = [];
    for (const r of dishRows) {
      if (pendingDishes.has(r.id)) continue;
      dishes.push({
        id: r.id,
        nameEn: r.name_en,
        nameKo: r.name_ko,
        description: r.description,
        artId: r.art_id,
        custom: true,
        createdBy: r.created_by ? canonicalPlayer(r.created_by as PlayerId) : undefined,
        deleted: r.deleted,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    }
    await db.customDishes.bulkPut(dishes);

    const spots: CustomSpot[] = [];
    for (const r of spotRows) {
      if (pendingSpots.has(r.id)) continue;
      spots.push({
        id: r.id,
        cityId: r.city_id,
        name: r.name,
        nameKo: r.name_ko,
        blurb: r.blurb,
        icon: r.icon,
        lat: r.lat,
        lng: r.lng,
        custom: true,
        createdBy: r.created_by ? canonicalPlayer(r.created_by as PlayerId) : undefined,
        deleted: r.deleted,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    }
    await db.customSpots.bulkPut(spots);
  });

  const newest = [
    ...photoRows.map((r) => r.updated_at),
    ...deletions.map((d) => d.deleted_at),
    ...dishRows.map((r) => r.updated_at),
    ...spotRows.map((r) => r.updated_at),
  ].reduce((m, t) => (t > m ? t : m), cursor);
  await setMeta('cursor', newest);

  await backfillThumbs();
}

async function download(path: string): Promise<Blob> {
  const { data, error } = await supabase!.storage.from(BUCKET).download(path);
  if (error) throw error;
  return data;
}

/** Downloads thumbnails for any known photo that lacks one (new photos, or an earlier interrupted sync). */
async function backfillThumbs(): Promise<void> {
  const missing = await db.photos.filter((p) => !p.deleted && p.uploaded && !p.thumb).toArray();
  const queue = [...missing];
  const worker = async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const blob = await download(`${p.id}_t.jpg`);
      await db.photos.update(p.id, { thumb: blob });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

/** Full-size image, fetched on first open and cached. */
export async function ensureFull(photoId: string): Promise<Blob | undefined> {
  const p = await db.photos.get(photoId);
  if (!p) return undefined;
  if (p.full) return p.full;
  if (!supabase || !p.uploaded) return p.thumb;
  try {
    const blob = await download(`${photoId}.jpg`);
    await db.photos.update(photoId, { full: blob });
    return blob;
  } catch {
    return p.thumb;
  }
}
