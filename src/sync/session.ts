import { db, getMeta, setMeta } from '../db/db';
import type { PlayerId } from '../types';
import { supabase } from './supabase';

export async function ensureSession(): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const res = await supabase.auth.signInAnonymously();
  if (res.error || !res.data.user) throw res.error ?? new Error('anonymous sign-in failed');
  return res.data.user.id;
}

export type JoinResult = 'ok' | 'wrong_code' | 'locked' | 'error';

export async function joinTrip(code: string, player: PlayerId): Promise<JoinResult> {
  if (!supabase) return 'error';
  try {
    await ensureSession();
    const { data, error } = await supabase.rpc('join_trip', { code: code.trim(), player });
    if (error) return 'error';
    if (data === 'ok') {
      await db.transaction('rw', db.meta, async () => {
        await setMeta('player', player);
        await setMeta('joined', true);
        // fresh join on this device (possibly a new anonymous user): re-pull everything
        await db.meta.delete('cursor');
      });
      return 'ok';
    }
    return data === 'locked' ? 'locked' : 'wrong_code';
  } catch {
    return 'error';
  }
}

/** True when this anonymous session is still a trip member. */
export async function verifyMembership(): Promise<boolean> {
  if (!supabase) return false;
  await ensureSession();
  const { data, error } = await supabase.from('trip_members').select('user_id, player').maybeSingle();
  if (error) throw error;
  if (!data) {
    await setMeta('joined', false);
    return false;
  }
  if ((await getMeta('player')) !== data.player) await setMeta('player', data.player);
  return true;
}
