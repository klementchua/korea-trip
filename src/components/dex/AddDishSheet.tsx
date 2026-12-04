import { useState } from 'react';
import { addCustomDish } from '../../db/dishes';
import type { CustomDish } from '../../types';
import { Sheet } from '../Sheet';
import { DishArt } from './art/DishArt';
import { ART_IDS } from './art/models';

export function AddDishSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (dish: CustomDish) => void;
}) {
  const [nameEn, setNameEn] = useState('');
  const [nameKo, setNameKo] = useState('');
  const [description, setDescription] = useState('');
  const [artId, setArtId] = useState('plate');
  const [saving, setSaving] = useState(false);
  const ready = nameEn.trim().length > 0 && !saving;

  async function save() {
    if (!ready) return;
    setSaving(true);
    const dish = await addCustomDish({ nameEn, nameKo, description, artId });
    onCreated(dish);
  }

  return (
    <Sheet title="Add food" subtitle="Shows up for everyone on the trip" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <input
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="Name"
          aria-label="Name"
          maxLength={60}
          required
          className="bg-seoul-3 h-11 w-full px-3 text-base"
        />
        <input
          value={nameKo}
          onChange={(e) => setNameKo(e.target.value)}
          placeholder="Korean name (optional)"
          aria-label="Korean name"
          maxLength={60}
          className="bg-seoul-3 h-11 w-full px-3 text-base"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short note (optional)"
          aria-label="Short note"
          rows={2}
          maxLength={200}
          className="bg-seoul-3 w-full resize-none px-3 py-2 text-base leading-snug"
        />
        <div>
          <p className="mb-2 text-sm font-bold">Icon</p>
          <div className="grid grid-cols-5 gap-2">
            {ART_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setArtId(id)}
                aria-label={id}
                aria-pressed={artId === id}
                className={`bg-seoul-3 aspect-square p-1 ${artId === id ? 'ring-ink ring-2' : ''}`}
              >
                <DishArt artId={id} className="size-full" />
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={!ready} className="bg-accent h-12 w-full font-bold text-white disabled:opacity-40">
          Add
        </button>
      </form>
    </Sheet>
  );
}
