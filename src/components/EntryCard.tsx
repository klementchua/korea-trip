import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { getMeta } from '../db/db';
import { deletePhoto } from '../db/photos';
import type { Photo, PlayerId } from '../types';
import { CaptionField } from './CaptionField';
import { Icon } from './Icon';
import { PhotoThumb } from './PhotoGallery';

function when(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** One photo = one entry: who took it, and a note. Only the taker can remove it. */
export function EntryCard({ photo }: { photo: Photo }) {
  const me = useLiveQuery(() => getMeta<PlayerId>('player'), []);
  const [confirm, setConfirm] = useState(false);
  const mine = !!me && photo.takenBy === me;

  return (
    <div className="bg-seoul-3 flex flex-col gap-2 p-3">
      <div className="flex gap-3">
        <PhotoThumb photo={photo} className="w-28 shrink-0 self-start" />
        <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
          <p className="text-sm font-bold">
            {photo.takenBy ?? 'Someone'} <span className="text-muted font-normal">{when(photo.createdAt)}</span>
          </p>
          {mine &&
            (confirm ? (
              <button
                onClick={() => void deletePhoto(photo.id)}
                className="bg-accent h-11 shrink-0 px-3 text-sm font-bold text-white"
              >
                Delete?
              </button>
            ) : (
              <button
                onClick={() => setConfirm(true)}
                aria-label="Delete your photo"
                className="grid size-11 shrink-0 place-items-center"
              >
                <Icon name="trash" size={18} />
              </button>
            ))}
        </div>
      </div>
      <CaptionField photo={photo} tone="light" placeholder="Add a note" />
    </div>
  );
}
