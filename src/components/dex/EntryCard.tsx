import { useEffect, useRef, useState } from 'react';
import { setCaption } from '../../db/photos';
import type { Photo } from '../../types';
import { PhotoThumb } from '../PhotoGallery';

/** Note saved while typing (debounced) and on unmount, same as the photo viewer caption. */
function NoteField({ photo }: { photo: Photo }) {
  const [text, setText] = useState<string>();
  const ref = useRef(text);
  ref.current = text;

  useEffect(() => {
    if (text === undefined) return;
    const t = window.setTimeout(() => void setCaption(photo.id, text), 600);
    return () => window.clearTimeout(t);
  }, [text, photo.id]);
  useEffect(
    () => () => {
      if (ref.current !== undefined) void setCaption(photo.id, ref.current);
    },
    [photo.id],
  );

  return (
    <input
      value={text ?? photo.caption ?? ''}
      onChange={(e) => setText(e.target.value)}
      placeholder="Note (optional)"
      maxLength={120}
      aria-label="Note"
      className="bg-page h-11 w-full min-w-0 px-3 text-sm"
    />
  );
}

function when(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** One photo = one entry: who took it, and a note. */
export function EntryCard({ photo }: { photo: Photo }) {
  return (
    <div className="bg-seoul-3 flex gap-3 p-3">
      <PhotoThumb photo={photo} className="w-32 shrink-0 self-start" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <p className="text-sm font-bold">
          {photo.takenBy ?? 'Someone'} <span className="text-muted font-normal">{when(photo.createdAt)}</span>
        </p>
        <NoteField photo={photo} />
      </div>
    </div>
  );
}
