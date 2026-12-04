import { db, enqueue, getMeta } from './db';
import type { Photo, PhotoKind, PlayerId } from '../types';

const FULL_MAX = 1600;
const THUMB_MAX = 400;

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
  } catch {
    // Fallback: <img> applies EXIF orientation by default
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return {
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      };
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', quality),
  );
}

function render(
  img: { source: CanvasImageSource; width: number; height: number },
  max: number,
  quality: number,
): Promise<Blob> {
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img.source, 0, 0, canvas.width, canvas.height);
  return toJpeg(canvas, quality);
}

export async function resizeImage(file: Blob): Promise<{ full: Blob; thumb: Blob }> {
  const img = await decode(file);
  try {
    const full = await render(img, FULL_MAX, 0.82);
    const thumb = await render(img, THUMB_MAX, 0.75);
    return { full, thumb };
  } finally {
    img.close();
  }
}

export async function addPhoto(kind: PhotoKind, refId: string, file: Blob): Promise<Photo> {
  const { full, thumb } = await resizeImage(file);
  const now = new Date().toISOString();
  const takenBy = await getMeta<PlayerId>('player');
  const photo: Photo = {
    id: crypto.randomUUID(),
    kind,
    refId,
    takenBy,
    eaters: kind === 'dish' && takenBy ? [takenBy] : [],
    deleted: false,
    createdAt: now,
    updatedAt: now,
    uploaded: false,
    full,
    thumb,
  };
  await db.transaction('rw', db.photos, db.outbox, async () => {
    await db.photos.add(photo);
    await enqueue({ type: 'upsertPhoto', photoId: photo.id });
  });
  return photo;
}

export async function addPhotos(kind: PhotoKind, refId: string, files: FileList | File[]): Promise<Photo[]> {
  const out: Photo[] = [];
  for (const f of Array.from(files)) out.push(await addPhoto(kind, refId, f));
  return out;
}

export async function setCaption(id: string, caption: string): Promise<void> {
  const photo = await db.photos.get(id);
  if (!photo || photo.deleted) return;
  const next = caption.trim() || undefined;
  if (next === photo.caption) return;
  await db.transaction('rw', db.photos, db.outbox, async () => {
    await db.photos.update(id, { caption: next, updatedAt: new Date().toISOString() });
    await enqueue({ type: 'upsertPhoto', photoId: id });
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const photo = await db.photos.get(id);
  const me = await getMeta<PlayerId>('player');
  // only the person who took it; push then removes the server row and the files
  if (!photo || photo.deleted || !me || photo.takenBy !== me) return;
  await db.transaction('rw', db.photos, db.outbox, async () => {
    if (!photo.uploaded) {
      // never reached the server: forget it entirely
      await db.photos.delete(id);
      await db.outbox.filter((o) => o.type === 'upsertPhoto' && o.photoId === id).delete();
    } else {
      await db.photos.put({
        ...photo,
        deleted: true,
        full: undefined,
        thumb: undefined,
        updatedAt: new Date().toISOString(),
      });
      await enqueue({ type: 'upsertPhoto', photoId: id });
    }
  });
}

export async function setEaters(id: string, eaters: PlayerId[]): Promise<void> {
  const photo = await db.photos.get(id);
  if (!photo || photo.deleted) return;
  await db.transaction('rw', db.photos, db.outbox, async () => {
    await db.photos.update(id, { eaters, updatedAt: new Date().toISOString() });
    await enqueue({ type: 'upsertPhoto', photoId: id });
  });
}
