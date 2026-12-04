import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { CITIES, CITY_BY_ID } from '../../data/spots';
import { db } from '../../db/db';
import type { CityId, Spot } from '../../types';
import { Icon } from '../Icon';
import { useBackClose } from '../Sheet';
import { AddSpotSheet } from './AddSpotSheet';
import { CityBoard } from './CityBoard';
import { KoreaBoard } from './KoreaBoard';
import { SpotSheet } from './SpotSheet';
import { useAllSpots } from './useAllSpots';

const VIEW_KEY = 'korea-dex-map-view';

type View = 'korea' | CityId;

function readView(): View {
  const v = localStorage.getItem(VIEW_KEY) as View | null;
  return v && v in CITY_BY_ID ? v : 'korea';
}

export function MapsScreen() {
  const [view, setView] = useState<View>(readView);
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
  const spots = useAllSpots();

  const progress = useMemo(() => {
    const out = {} as Record<CityId, { done: number; total: number }>;
    for (const c of CITIES) {
      const citySpots = spots.filter((s) => s.cityId === c.id);
      out[c.id] = { done: citySpots.filter((s) => set.has(s.id)).length, total: citySpots.length };
    }
    return out;
  }, [set, spots]);

  const go = (v: View) => {
    localStorage.setItem(VIEW_KEY, v);
    setView(v);
  };

  const openCity = (id: CityId) => {
    go(id);
  };

  const done = spots.filter((s) => set.has(s.id)).length;

  return (
    <div className="px-4 pb-6">
      {view === 'korea' ? (
        <>
          <div className="my-3 flex items-baseline justify-between">
            <h2 className="text-lg font-bold">South Korea</h2>
            <p className="font-bold">
              {done} / {spots.length} spots
            </p>
          </div>
          <KoreaBoard progress={progress} onOpen={openCity} />
        </>
      ) : (
        <CityView
          cityId={view}
          spots={spots.filter((s) => s.cityId === view)}
          progress={progress[view]}
          collected={set}
          onBack={() => go('korea')}
          onOpenSpot={setOpen}
        />
      )}
      {open && <SpotSheet key={open.id} spot={open} onClose={() => setOpen(undefined)} onOpenSpot={setOpen} />}
    </div>
  );
}

function CityView({
  cityId,
  spots,
  progress,
  collected,
  onBack,
  onOpenSpot,
}: {
  cityId: CityId;
  spots: Spot[];
  progress: { done: number; total: number };
  collected: Set<string>;
  onBack: () => void;
  onOpenSpot: (s: Spot) => void;
}) {
  useBackClose(onBack);
  const [adding, setAdding] = useState(false);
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
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="bg-seoul-3 mb-3 flex h-11 w-full items-center justify-center gap-1 font-bold"
      >
        <Icon name="plus" size={18} /> Add place
      </button>
      <CityBoard cityId={cityId} spots={spots} collected={collected} onOpenSpot={onOpenSpot} />
      {adding && (
        <AddSpotSheet
          cityId={cityId}
          onClose={() => setAdding(false)}
          onCreated={(spot) => {
            setAdding(false);
            onOpenSpot(spot);
          }}
        />
      )}
    </>
  );
}
