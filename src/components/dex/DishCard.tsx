import { useEffect, useRef, useState } from 'react';
import type { Dish } from '../../types';
import { Icon } from '../Icon';
import { DishArt } from './art/DishArt';

interface Props {
  dish: Dish;
  discovered: boolean;
  onOpen: () => void;
}

export function DishCard({ dish, discovered, onOpen }: Props) {
  // mounts only after the photo query has resolved, so saved dishes start in colour
  const [shown, setShown] = useState(discovered);
  const [flipping, setFlipping] = useState(false);
  const shownRef = useRef(discovered);

  useEffect(() => {
    if (discovered === shownRef.current) return;
    shownRef.current = discovered;
    if (!discovered) {
      setShown(false);
      return;
    }
    setShown(true);
    setFlipping(true);
    const end = window.setTimeout(() => setFlipping(false), 700);
    return () => window.clearTimeout(end);
  }, [discovered]);

  return (
    <button
      onClick={onOpen}
      className="flex flex-col items-center text-center"
      aria-label={`${dish.nameEn}${shown ? ', eaten' : ', not eaten yet'}`}
    >
      <span
        className={`chunk relative block aspect-square w-full p-1.5 ${shown ? 'bg-seoul-1' : 'bg-seoul-3'} ${
          flipping ? 'animate-flip' : ''
        }`}
      >
        <DishArt artId={dish.artId} silhouette={!shown} className="size-full" />
        {shown && (
          <span className="bg-sun animate-pop absolute top-1 right-1 grid size-6 place-items-center">
            <Icon name="check" size={16} />
          </span>
        )}
      </span>
      <span className={`mt-1.5 min-h-8 text-xs leading-tight font-bold ${shown ? '' : 'text-muted'}`}>{dish.nameEn}</span>
    </button>
  );
}
