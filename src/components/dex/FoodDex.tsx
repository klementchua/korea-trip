import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { DISHES } from '../../data/dishes';
import { db } from '../../db/db';
import type { CustomDish } from '../../types';
import { Icon } from '../Icon';
import { AddDishSheet } from './AddDishSheet';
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
  const custom = useLiveQuery(
    async () =>
      (await db.customDishes.toArray())
        .filter((d) => !d.deleted)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [],
  );
  const [openId, setOpenId] = useState<string>();
  const [adding, setAdding] = useState(false);

  const ready = eaten !== undefined && custom !== undefined;
  const set = eaten ?? new Set<string>();
  const dishes = [...DISHES, ...(custom ?? [])];
  const found = dishes.filter((d) => set.has(d.id)).length;
  const open = dishes.find((d) => d.id === openId);

  return (
    <div className="px-4 pb-6">
      {ready && (
        <>
          <div className="mb-5">
            <p className="text-lg font-bold">
              {found} / {dishes.length} eaten
            </p>
            <div className="bg-seoul-3 mt-1.5 h-4 w-full" role="progressbar" aria-valuenow={found} aria-valuemax={dishes.length}>
              <div
                className="bg-accent h-full transition-[width] duration-500"
                style={{
                  width: `${dishes.length ? (found / dishes.length) * 100 : 0}%`,
                  clipPath: 'polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-x-3 gap-y-3">
            {dishes.map((dish) => (
              <DishCard key={dish.id} dish={dish} discovered={set.has(dish.id)} onOpen={() => setOpenId(dish.id)} />
            ))}
          </div>
          <button
            onClick={() => setAdding(true)}
            className="bg-seoul-3 mt-4 flex h-12 w-full items-center justify-center gap-2 font-bold"
          >
            <Icon name="plus" size={20} /> Add food
          </button>
        </>
      )}

      {open && <DishSheet key={open.id} dish={open} onClose={() => setOpenId(undefined)} />}
      {adding && (
        <AddDishSheet
          onClose={() => setAdding(false)}
          onCreated={(dish: CustomDish) => {
            setAdding(false);
            setOpenId(dish.id);
          }}
        />
      )}
    </div>
  );
}
