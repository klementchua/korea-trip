import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { DISHES } from '../../data/dishes';
import { db } from '../../db/db';
import { DishCard } from './DishCard';
import { DishSheet } from './DishSheet';

export function FoodDex() {
  // a dish counts as eaten once it has at least one (non-deleted) photo
  const eaten = useLiveQuery(async () => {
    const ids = new Set<string>();
    await db.photos
      .where('[kind+refId]')
      .between(['dish', ''], ['dish', '\uffff'])
      .each((p) => {
        if (!p.deleted) ids.add(p.refId);
      });
    return ids;
  }, []);
  const [openId, setOpenId] = useState<string>();

  const ready = eaten !== undefined;
  const set = eaten ?? new Set<string>();
  const found = DISHES.filter((d) => set.has(d.id)).length;
  const open = DISHES.find((d) => d.id === openId);

  return (
    <div className="px-4 pb-6">
      {ready && (
        <>
          <div className="mb-5">
            <p className="text-lg font-bold">
              {found} / {DISHES.length} eaten
            </p>
            <div className="bg-seoul-3 mt-1.5 h-4 w-full" role="progressbar" aria-valuenow={found} aria-valuemax={DISHES.length}>
              <div
                className="bg-accent h-full transition-[width] duration-500"
                style={{
                  width: `${(found / DISHES.length) * 100}%`,
                  clipPath: 'polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-x-3 gap-y-3">
            {DISHES.map((dish) => (
              <DishCard key={dish.id} dish={dish} discovered={set.has(dish.id)} onOpen={() => setOpenId(dish.id)} />
            ))}
          </div>
        </>
      )}

      {open && <DishSheet key={open.id} dish={open} onClose={() => setOpenId(undefined)} />}
    </div>
  );
}
