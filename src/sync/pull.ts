import { canonicalPlayer } from '../data/players';
import { db, getMeta, setMeta } from '../db/db';
import type { PlayerId, Photo } from '../types';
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

async function fetchAll<T extends { updated_at: string }>(table: 'photos', since: string): Promise<T[]> {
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

export async function pullDelta(): Promise<void> {
  const cursor = (await getMeta<string>('cursor')) ?? '1970-01-01T00:00:00Z';
  const since = new Date(Math.max(0, new Date(cursor).getTime() - OVERLAP_MS)).toISOString();

  const photoRows = await fetchAll<PhotoRow>('photos', since);

  await db.transaction('rw', db.photos, db.outbox, async () => {
    const pending = await db.outbox.toArray();
    const pendingPhotos = new Set(pending.map((o) => o.photoId));

    const photos: Photo[] = [];
    for (const r of photoRows) {
      if (pendingPhotos.has(r.id)) continue;
      const prev = await db.photos.get(r.id);
      photos.push({
        id: r.id,
        kind: r.kind,
        refId: r.ref_id,
        caption: r.caption ?? undefined,
        takenBy: r.taken_by ? canonicalPlayer(r.taken_by as PlayerId) : undefined,
        eaters: (r.eaters ?? []).map((e) => canonicalPlayer(e as PlayerId)),
        deleted: r.deleted,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        uploaded: true,
        thumb: r.deleted ? undefined : prev?.thumb,
        full: r.deleted ? undefined : prev?.full,
      });
    }
    await db.photos.bulkPut(photos);

  });

  const newest = photoRows.reduce((m, r) => (r.updated_at > m ? r.updated_at : m), cursor);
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
