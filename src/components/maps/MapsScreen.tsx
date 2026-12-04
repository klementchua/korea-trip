import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { CITIES, CITY_BY_ID, SPOTS } from '../../data/spots';
import { db } from '../../db/db';
import { VIEW_H, VIEW_W } from '../../lib/projection';
import type { CityId, Spot } from '../../types';
import { Icon } from '../Icon';
import { useBackClose } from '../Sheet';
import { CityBoard } from './CityBoard';
import { KoreaBoard } from './KoreaBoard';
import { SpotSheet } from './SpotSheet';

const VIEW_KEY = 'korea-dex-map-view';

type View = 'korea' | CityId;

function readView(): View {
  const v = localStorage.getItem(VIEW_KEY) as View | null;
  return v && v in CITY_BY_ID && SPOTS.filter((s) => s.cityId === v).length > 1 ? v : 'korea';
}

export function MapsScreen() {
  const [view, setView] = useState<View>(readView);
  const [origin, setOrigin] = useState({ x: VIEW_W / 2, y: VIEW_H / 2 });
  const [open, setOpen] = useState<Spot>();

  const collected = useLiveQuery(async () => {
    const ids = new Set<string>();
    await db.photos
      .where('[kind+refId]')
      .between(['spot', ''], ['spot', '\uffff'])
      .each((p) => {
        if (!p.deleted) ids.add(p.refId);
      });
    return ids;
  }, []);
  const set = collected ?? new Set<string>();

  const progress = useMemo(() => {
    const out = {} as Record<CityId, { done: number; total: number }>;
    for (const c of CITIES) {
      const spots = SPOTS.filter((s) => s.cityId === c.id);
      out[c.id] = { done: spots.filter((s) => set.has(s.id)).length, total: spots.length };
    }
    return out;
  }, [set]);

  const go = (v: View) => {
    localStorage.setItem(VIEW_KEY, v);
    setView(v);
  };

  const openCity = (id: CityId, at: { x: number; y: number }) => {
    const spots = SPOTS.filter((s) => s.cityId === id);
    // regions with a single spot skip the board entirely
    if (spots.length === 1) {
      setOpen(spots[0]);
      return;
    }
    setOrigin(at);
    go(id);
  };

  const done = SPOTS.filter((s) => set.has(s.id)).length;

  return (
    <div className="px-4 pb-6">
      {view === 'korea' ? (
        <>
          <div className="my-3 flex items-baseline justify-between">
            <h2 className="text-lg font-bold">South Korea</h2>
            <p className="font-bold">
              {done} / {SPOTS.length} spots
            </p>
          </div>
          <KoreaBoard progress={progress} onOpen={openCity} />
        </>
      ) : (
        <CityView
          cityId={view}
          origin={origin}
          progress={progress[view]}
          collected={set}
          onBack={() => go('korea')}
          onOpenSpot={setOpen}
        />
      )}
      {open && <SpotSheet key={open.id} spot={open} onClose={() => setOpen(undefined)} />}
    </div>
  );
}

function CityView({
  cityId,
  origin,
  progress,
  collected,
  onBack,
  onOpenSpot,
}: {
  cityId: CityId;
  origin: { x: number; y: number };
  progress: { done: number; total: number };
  collected: Set<string>;
  onBack: () => void;
  onOpenSpot: (s: Spot) => void;
}) {
  useBackClose(onBack);
  const city = CITY_BY_ID[cityId];
  return (
    <>
      <div className="my-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="bg-seoul-3 btn-press flex h-11 items-center gap-1 pr-4 pl-2 font-bold"
          aria-label="Back to Korea map"
        >
          <Icon name="back" size={20} /> Korea
        </button>
        <h2 className="flex-1 text-lg font-bold" style={{ color: city.tint }}>
          {city.label}
        </h2>
        <p className="font-bold">
          {progress.done} / {progress.total} spots
        </p>
      </div>
      <div className="animate-zoom-in" style={{ transformOrigin: `${(origin.x / VIEW_W) * 100}% ${(origin.y / VIEW_H) * 100}%` }}>
        <CityBoard cityId={cityId} collected={collected} onOpenSpot={onOpenSpot} />
      </div>
    </>
  );
}
