import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useSyncExternalStore } from 'react';
import { db } from '../db/db';
import { getSyncState, installSyncTriggers, runSync, subscribeSync } from './engine';

export function useSync() {
  const state = useSyncExternalStore(subscribeSync, getSyncState);
  const pending = useLiveQuery(() => db.outbox.count(), [], 0);

  useEffect(() => {
    installSyncTriggers();
  }, []);

  // any new local write: push soon
  useEffect(() => {
    if (pending > 0) {
      const t = window.setTimeout(() => void runSync(), 800);
      return () => window.clearTimeout(t);
    }
  }, [pending]);

  return { ...state, pending };
}
