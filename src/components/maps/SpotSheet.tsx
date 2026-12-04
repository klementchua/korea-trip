import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { CITY_BY_ID } from '../../data/spots';
import { getMeta } from '../../db/db';
import { addPhotos } from '../../db/photos';
import { deleteCustomSpot } from '../../db/spots';
import { kakaoLink, naverAppLink, naverWebLink } from '../../lib/mapLinks';
import type { CustomSpot, PlayerId, Spot } from '../../types';
import { Icon } from '../Icon';
import { EntryCard } from '../EntryCard';
import { usePhotos } from '../PhotoGallery';
import { PhotoPicker } from '../PhotoPicker';
import { Sheet } from '../Sheet';
import { AddSpotSheet } from './AddSpotSheet';

function isCustom(spot: Spot): spot is CustomSpot {
  return (spot as CustomSpot).custom === true;
}

function openNaver(spot: Spot) {
  // try the app; if the page is still visible shortly after, fall back to the web map
  const t = window.setTimeout(() => {
    if (document.visibilityState === 'visible') window.open(naverWebLink(spot), '_blank', 'noopener');
  }, 900);
  const cancel = () => {
    if (document.visibilityState === 'hidden') window.clearTimeout(t);
  };
  document.addEventListener('visibilitychange', cancel, { once: true });
  window.location.href = naverAppLink(spot);
}

export function SpotSheet({
  spot,
  onClose,
  onOpenSpot,
}: {
  spot: Spot;
  onClose: () => void;
  onOpenSpot: (spot: Spot) => void;
}) {
  const photos = usePhotos('spot', spot.id);
  const me = useLiveQuery(() => getMeta<PlayerId>('player'), []);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [adding, setAdding] = useState(false);
  const city = CITY_BY_ID[spot.cityId];
  const mine = isCustom(spot) && !!me && spot.createdBy === me;
  const subtitle = [spot.nameKo, city.label].filter(Boolean).join('  ·  ');

  return (
    <Sheet title={spot.name} subtitle={subtitle} onClose={onClose}>
      <div className="space-y-4">
        {spot.blurb && <p>{spot.blurb}</p>}

        {photos.length > 0 && (
          <div className="space-y-3">
            {photos.map((p) => (
              <EntryCard key={p.id} photo={p} />
            ))}
          </div>
        )}
        {!photos.length && <p className="text-muted text-sm">No photos yet. Add one to light this spot up.</p>}

        <PhotoPicker onFiles={(files) => addPhotos('spot', spot.id, files).then(() => undefined)} />

        <div className="flex gap-3">
          <a
            href={kakaoLink(spot)}
            target="_blank"
            rel="noopener"
            className="bg-seoul-3 flex h-12 flex-1 items-center justify-center gap-2 font-bold"
          >
            Kakao Map <Icon name="external" size={16} />
          </a>
          <button
            onClick={() => openNaver(spot)}
            className="bg-seoul-3 flex h-12 flex-1 items-center justify-center gap-2 font-bold"
          >
            Naver Map <Icon name="external" size={16} />
          </button>
        </div>

        <button type="button" onClick={() => setAdding(true)} className="text-muted h-11 w-full text-sm font-bold">
          Add another place in {city.label}
        </button>

        {mine &&
          (confirmDelete ? (
            <button
              onClick={() => void deleteCustomSpot(spot.id).then(onClose)}
              className="text-accent h-11 w-full text-sm font-bold"
            >
              Delete this place?
            </button>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="text-muted h-11 w-full text-sm font-bold">
              Delete place
            </button>
          ))}
      </div>
      {adding && (
        <AddSpotSheet
          cityId={spot.cityId}
          onClose={() => setAdding(false)}
          onCreated={(created) => {
            setAdding(false);
            onOpenSpot(created);
          }}
        />
      )}
    </Sheet>
  );
}
