import { getMeta } from '../db/db';
import { requestPersist } from '../lib/storage';
import { classify } from './errors';
import { pullDelta } from './pull';
import { pushOutbox } from './push';
import { ensureSession, verifyMembership } from './session';
import { supabase } from './supabase';

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'needs-join' | 'error' | 'disabled';

export interface SyncState {
  status: SyncStatus;
  lastSyncAt?: number;
}

let state: SyncState = { status: supabase ? 'idle' : 'disabled' };
const listeners = new Set<() => void>();

function setState(next: SyncState) {
  state = next;
  listeners.forEach((l) => l());
}

export const getSyncState = () => state;
export function subscribeSync(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

let running = false;
let again = false;
let membershipVerified = false;

async function cycle(): Promise<void> {
  if (!supabase) return setState({ status: 'disabled' });
  if (!(await getMeta<boolean>('joined'))) return setState({ status: 'needs-join' });
  if (!navigator.onLine) return setState({ status: 'offline', lastSyncAt: state.lastSyncAt });

  setState({ status: 'syncing', lastSyncAt: state.lastSyncAt });
  try {
    await ensureSession();
    if (!membershipVerified) {
      if (!(await verifyMembership())) return setState({ status: 'needs-join' });
      membershipVerified = true;
    }
    await pushOutbox();
    await pullDelta();
    setState({ status: 'idle', lastSyncAt: Date.now() });
  } catch (err) {
    const kind = classify(err);
    if (kind === 'network') setState({ status: 'offline', lastSyncAt: state.lastSyncAt });
    else if (kind === 'auth') {
      membershipVerified = false;
      setState({ status: 'needs-join', lastSyncAt: state.lastSyncAt });
    } else {
      console.warn('sync failed', err);
      setState({ status: 'error', lastSyncAt: state.lastSyncAt });
    }
  }
}

/** Safe to call from anywhere; coalesces concurrent calls. */
export async function runSync(): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      await cycle();
    } while (again);
  } finally {
    running = false;
  }
}

export function forgetMembershipCheck(): void {
  membershipVerified = false;
}

let installed = false;
/** Wires the triggers: open, foreground, back online, periodic while visible. */
export function installSyncTriggers(): void {
  if (installed) return;
  installed = true;
  void requestPersist();
  const kick = () => void runSync();
  window.addEventListener('online', kick);
  window.addEventListener('offline', () => setState({ status: 'offline', lastSyncAt: state.lastSyncAt }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') kick();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') kick();
  }, 60_000);
  kick();
}
