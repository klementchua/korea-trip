import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { BottomTabs, type Tab } from './components/BottomTabs';
import { JoinScreen } from './components/JoinScreen';
import { TopBar } from './components/TopBar';
import { FoodDex } from './components/dex/FoodDex';
import { MapsScreen } from './components/maps/MapsScreen';
import { getMeta } from './db/db';
import { runSync } from './sync/engine';
import { supabase } from './sync/supabase';
import { useSync } from './sync/useSync';
import type { PlayerId } from './types';

const TAB_KEY = 'korea-dex-tab';

function readTab(): Tab {
  return localStorage.getItem(TAB_KEY) === 'maps' ? 'maps' : 'dex';
}

export default function App() {
  const [tab, setTab] = useState<Tab>(readTab);
  const [joinOpen, setJoinOpen] = useState(false);
  const sync = useSync();

  const gate = useLiveQuery(async () => ({
    joined: (await getMeta<boolean>('joined')) === true,
    skipped: (await getMeta<boolean>('skipped')) === true,
    player: await getMeta<PlayerId>('player'),
  }));

  if (!gate) return <div className="bg-seoul-1 h-dvh" />;

  const needsGate = !!supabase && !gate.joined && !gate.skipped;
  if (needsGate || joinOpen) {
    return <JoinScreen initialPlayer={gate.player} onClose={() => setJoinOpen(false)} />;
  }

  const changeTab = (t: Tab) => {
    localStorage.setItem(TAB_KEY, t);
    setTab(t);
  };

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col">
      <TopBar
        title={tab === 'dex' ? 'Food Dex' : 'Places'}
        status={sync.status}
        pending={sync.pending}
        onJoin={() => setJoinOpen(true)}
        onRetry={() => void runSync()}
      />
      <main className="min-h-0 flex-1 overflow-y-auto pt-3">
        {tab === 'dex' ? <FoodDex /> : <MapsScreen />}
      </main>
      <BottomTabs tab={tab} onChange={changeTab} />
    </div>
  );
}
