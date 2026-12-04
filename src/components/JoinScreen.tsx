import { useState } from 'react';
import { PLAYERS } from '../data/players';
import { setMeta } from '../db/db';
import { forgetMembershipCheck, runSync } from '../sync/engine';
import { joinTrip, type JoinResult } from '../sync/session';
import type { PlayerId } from '../types';

interface Props {
  onClose: () => void;
  initialPlayer?: PlayerId;
}

const MESSAGES: Record<Exclude<JoinResult, 'ok'>, string> = {
  wrong_code: "That code isn't right.",
  locked: 'Too many wrong tries. Wait ten minutes.',
  error: "Couldn't reach the server. Check your connection.",
};

export function JoinScreen({ onClose, initialPlayer }: Props) {
  const [player, setPlayer] = useState<PlayerId | undefined>(initialPlayer);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit() {
    if (!player || !code.trim()) return;
    setBusy(true);
    setError(undefined);
    const res = await joinTrip(code, player);
    setBusy(false);
    if (res === 'ok') {
      forgetMembershipCheck();
      void runSync();
      onClose();
    } else setError(MESSAGES[res]);
  }

  async function skip() {
    await setMeta('skipped', true);
    onClose();
  }

  return (
    <div className="bg-page fixed inset-0 z-50 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 py-10">
        <h1 className="text-3xl leading-tight font-bold">Who's eating?</h1>
        <p className="text-muted mt-2">Pick your name once. Photos and dishes then sync between your phones.</p>

        <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Player">
          {PLAYERS.map((p) => (
            <button
              key={p}
              role="radio"
              aria-checked={player === p}
              onClick={() => setPlayer(p)}
              className={`chunk h-14 text-lg font-bold ${player === p ? 'bg-sun animate-pop' : 'bg-seoul-1'}`}
            >
              {p}
            </button>
          ))}
        </div>

        <label className="mt-6 block">
          <span className="text-muted text-sm font-bold">Trip code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="border-ink mt-1 h-12 w-full border-2 bg-white px-3 text-lg"
            onKeyDown={(e) => e.key === 'Enter' && void submit()}
          />
        </label>
        {error && (
          <p role="alert" className="text-accent mt-2 text-sm font-bold">
            {error}
          </p>
        )}

        <button
          onClick={() => void submit()}
          disabled={!player || !code.trim() || busy}
          className="chunk bg-accent btn-press mt-6 h-14 text-lg font-bold text-white disabled:opacity-40"
        >
          {busy ? 'Joining...' : 'Join'}
        </button>
        <button onClick={() => void skip()} className="text-muted mt-3 h-12 font-bold underline">
          Skip for now
        </button>
        <p className="text-muted mt-auto pt-6 text-xs">
          Skipping works fine. Everything stays on this phone and syncs when you join later.
        </p>
      </div>
    </div>
  );
}
