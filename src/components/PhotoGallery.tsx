import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db, getMeta } from '../db/db';
import { deletePhoto } from '../db/photos';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { ensureFull } from '../sync/pull';
import type { Photo, PhotoKind, PlayerId } from '../types';
import { CaptionField } from './CaptionField';
import { Icon } from './Icon';
import { useBackClose } from './Sheet';

export function usePhotos(kind: PhotoKind, refId: string): Photo[] {
  return (
    useLiveQuery(
      async () => {
        const rows = await db.photos.where('[kind+refId]').equals([kind, refId]).toArray();
        return rows.filter((p) => !p.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      },
      [kind, refId],
      [],
    ) ?? []
  );
}

function Thumb({ photo, onOpen }: { photo: Photo; onOpen: () => void }) {
  const url = useObjectUrl(photo.thumb ?? photo.full);
  return (
    <button
      onClick={onOpen}
      className="bg-seoul-3 relative aspect-square overflow-hidden"
      aria-label={photo.caption ? `Open photo: ${photo.caption}` : 'Open photo'}
    >
      {url ? (
        <img src={url} alt={photo.caption ?? ''} className="size-full object-cover" />
      ) : (
        <span className="text-muted absolute inset-0 grid place-items-center text-xs">Loading</span>
      )}
      {!photo.uploaded && (
        <span className="bg-sun absolute right-1 bottom-1 grid size-5 place-items-center" title="Waiting to upload">
          <Icon name="cloud-off" size={14} />
        </span>
      )}
    </button>
  );
}

function Viewer({ photoId, onClose }: { photoId: string; onClose: () => void }) {
  useBackClose(onClose);
  const photo = useLiveQuery(() => db.photos.get(photoId), [photoId]);
  const me = useLiveQuery(() => getMeta<PlayerId>('player'), []);
  const [full, setFull] = useState<Blob>();
  const [confirm, setConfirm] = useState(false);
  const url = useObjectUrl(full ?? photo?.thumb ?? photo?.full);

  useEffect(() => {
    let alive = true;
    void ensureFull(photoId).then((b) => alive && setFull(b));
    return () => {
      alive = false;
    };
  }, [photoId]);

  if (!photo) return null;
  const current = photo;
  const fullBlob = full ?? current.full;

  async function remove() {
    await deletePhoto(photoId);
    onClose();
  }

  async function download() {
    if (!fullBlob) return;
    const name = `korea-dex-${current.refId}.jpg`;
    const file = new File([fullBlob], name, { type: 'image/jpeg' });
    // iOS ignores <a download> on blob URLs and would replace the page; the share sheet saves it
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (ios && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <div className="bg-ink fixed inset-0 z-50 flex flex-col text-white" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between p-3">
        <span className="bg-white/15 px-3 py-1 text-sm">{current.takenBy ? `by ${current.takenBy}` : 'Photo'}</span>
        <button onClick={onClose} aria-label="Close photo" className="grid size-11 place-items-center bg-white/15">
          <Icon name="close" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {url && <img src={url} alt={current.caption ?? ''} className="max-h-full max-w-full object-contain" />}
      </div>
      <div className="flex flex-col gap-2 p-3 pb-[calc(0.75rem+var(--safe-bottom))]">
        <div className="flex justify-end gap-2">
          <button
            onClick={() => void download()}
            disabled={!fullBlob}
            aria-label="Download photo"
            className="grid size-11 shrink-0 place-items-center bg-white/15 disabled:opacity-40"
          >
            <Icon name="download" />
          </button>
          {current.takenBy === me &&
            (confirm ? (
              <button onClick={() => void remove()} className="bg-accent h-11 shrink-0 px-4 font-bold">
                Delete?
              </button>
            ) : (
              <button
                onClick={() => setConfirm(true)}
                aria-label="Delete photo"
                className="grid size-11 shrink-0 place-items-center bg-white/15"
              >
                <Icon name="trash" />
              </button>
            ))}
        </div>
        <CaptionField photo={current} tone="dark" placeholder="Add a caption" />
      </div>
    </div>
  );
}

/** A single thumbnail that opens the full-screen viewer (caption, delete). */
export function PhotoThumb({ photo, className }: { photo: Photo; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={className}>
        <Thumb photo={photo} onOpen={() => setOpen(true)} />
      </div>
      {open && <Viewer photoId={photo.id} onClose={() => setOpen(false)} />}
    </>
  );
}
