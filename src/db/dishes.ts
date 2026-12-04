import { db, enqueue, getMeta } from './db';
import type { CustomDish, PlayerId } from '../types';

export async function addCustomDish(input: {
  nameEn: string;
  nameKo: string;
  description: string;
  artId: string;
}): Promise<CustomDish> {
  const now = new Date().toISOString();
  const dish: CustomDish = {
    id: `custom-${crypto.randomUUID()}`,
    nameEn: input.nameEn.trim(),
    nameKo: input.nameKo.trim(),
    description: input.description.trim(),
    artId: input.artId,
    custom: true,
    createdBy: await getMeta<PlayerId>('player'),
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.transaction('rw', db.customDishes, db.outbox, async () => {
    await db.customDishes.add(dish);
    await enqueue({ type: 'upsertDish', dishId: dish.id });
  });
  return dish;
}

/** Only the person who added it. The row stays (flagged) so the other phones drop it. */
export async function deleteCustomDish(id: string): Promise<void> {
  const dish = await db.customDishes.get(id);
  const me = await getMeta<PlayerId>('player');
  if (!dish || dish.deleted || !me || dish.createdBy !== me) return;
  await db.transaction('rw', db.customDishes, db.outbox, async () => {
    await db.customDishes.update(id, { deleted: true, updatedAt: new Date().toISOString() });
    await enqueue({ type: 'upsertDish', dishId: id });
  });
}
