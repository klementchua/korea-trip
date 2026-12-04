import { zipSync } from 'fflate';
import { db } from './db';
import { ensureFull } from '../sync/pull';

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export async function buildBackupZip(): Promise<File> {
  const photos = await db.photos.toArray();
  const live = photos.filter((p) => !p.deleted);

  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {};
  for (const p of live) {
    const blob = await ensureFull(p.id);
    if (blob) files[`photos/${p.id}.jpg`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
  }
  const dishes = (await db.customDishes.toArray()).filter((d) => !d.deleted);
  const spots = (await db.customSpots.toArray()).filter((s) => !s.deleted);
  const meta = {
    version: 4,
    exportedAt: new Date().toISOString(),
    photos: live.map(({ thumb: _t, full: _f, ...rest }) => rest),
    customDishes: dishes,
    customSpots: spots,
  };
  files['data.json'] = new TextEncoder().encode(JSON.stringify(meta, null, 2));

  const zipped = zipSync(files);
  return new File([zipped as BlobPart], `korea-dex-backup-${stamp()}.zip`, { type: 'application/zip' });
}

/** Share sheet where supported (AirDrop, chat apps), otherwise a normal download. */
export async function exportBackup(): Promise<void> {
  const file = await buildBackupZip();
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Korea Dex backup' });
      return;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
