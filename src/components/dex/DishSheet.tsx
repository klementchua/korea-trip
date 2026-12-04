import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { getMeta } from '../../db/db';
import { deleteCustomDish } from '../../db/dishes';
import { addPhotos } from '../../db/photos';
import type { CustomDish, Dish, PlayerId } from '../../types';
import { Icon } from '../Icon';
import { usePhotos } from '../PhotoGallery';
import { PhotoPicker } from '../PhotoPicker';
import { Sheet } from '../Sheet';
import { DishArt } from './art/DishArt';
import { EntryCard } from '../EntryCard';
import { Stamp } from './StampReveal';

interface Props {
  dish: Dish;
  onClose: () => void;
}

function isCustom(dish: Dish): dish is CustomDish {
  return (dish as CustomDish).custom === true;
}

export function DishSheet({ dish, onClose }: Props) {
  const photos = usePhotos('dish', dish.id);
  const me = useLiveQuery(() => getMeta<PlayerId>('player'), []);
  const [reveal, setReveal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const eaten = photos.length > 0;
  const mine = isCustom(dish) && !!me && dish.createdBy === me;

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!reveal) return;
    const t = window.setTimeout(() => closeRef.current(), 1300);
    return () => window.clearTimeout(t);
  }, [reveal]);

  async function onFiles(files: File[]) {
    const first = photos.length === 0;
    await addPhotos('dish', dish.id, files);
    if (first) setReveal(true);
  }

  return (
    <Sheet title={dish.nameEn} subtitle={dish.nameKo} onClose={onClose}>
      {reveal ? (
        <div className="relative grid place-items-center py-6">
          <DishArt artId={dish.artId} className="animate-flip size-56" />
          <Stamp className="absolute w-56" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-seoul-3 chunk mx-auto w-48 p-2">
            <DishArt artId={dish.artId} silhouette={!eaten} className="size-full" />
          </div>
          {dish.description && <p>{dish.description}</p>}
          {dish.dare && <p className="bg-sun inline-block px-2 py-1 text-sm font-bold">Optional dare</p>}
          {dish.hint && (
            <p className="text-muted flex gap-2 text-sm">
              <Icon name="pin" size={18} className="shrink-0" /> {dish.hint}
            </p>
          )}

          <div>
            <p className="mb-2 text-sm font-bold">{eaten ? 'Add another photo' : 'Add a photo to check it off'}</p>
            <PhotoPicker onFiles={onFiles} />
          </div>

          {photos.length > 0 && (
            <div className="space-y-3">
              {photos.map((p) => (
                <EntryCard key={p.id} photo={p} />
              ))}
            </div>
          )}

          {mine &&
            (confirmDelete ? (
              <button
                onClick={() => void deleteCustomDish(dish.id).then(onClose)}
                className="text-accent h-11 w-full text-sm font-bold"
              >
                Delete this dish?
              </button>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="text-muted h-11 w-full text-sm font-bold">
                Delete dish
              </button>
            ))}
        </div>
      )}
    </Sheet>
  );
}
