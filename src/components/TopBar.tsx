import { useState } from 'react';
import { exportBackup } from '../db/backup';
import { Icon } from './Icon';
import { SyncChip } from './SyncChip';
import type { SyncStatus } from '../sync/engine';

interface Props {
  title: string;
  status: SyncStatus;
  pending: number;
  onJoin: () => void;
  onRetry: () => void;
}

export function TopBar({ title, status, pending, onJoin, onRetry }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function doExport() {
    setBusy(true);
    try {
      await exportBackup();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <header className="app-header relative flex shrink-0 items-center gap-2 px-4 pt-[env(safe-area-inset-top)]">
      <h1 className="flex-1 py-3 text-2xl font-bold tracking-tight">{title}</h1>
      <SyncChip status={status} pending={pending} onJoin={onJoin} onRetry={onRetry} />
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="More"
        aria-expanded={open}
        className="grid size-11 place-items-center"
      >
        <Icon name="more" />
      </button>
      {open && (
        <>
          <button aria-label="Close menu" className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
          <div className="bg-page border-ink/15 absolute top-full right-3 z-30 w-56 border-2 p-1 shadow-[3px_3px_0_var(--color-ink)]">
            <button
              onClick={() => void doExport()}
              disabled={busy}
              className="flex h-12 w-full items-center gap-2 px-3 text-left font-bold"
            >
              <Icon name="download" /> {busy ? 'Packing...' : 'Export backup'}
            </button>
          </div>
        </>
      )}
      <svg
        aria-hidden
        viewBox="0 0 390 12"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 -bottom-[11px] h-3 w-full"
      >
        <defs>
          <linearGradient id="header-edge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f6c9d8" />
            <stop offset="0.52" stopColor="#f3d0e4" />
            <stop offset="1" stopColor="#e3cef2" />
          </linearGradient>
        </defs>
        <polygon
          points="0,0 390,0 365,12 330,0 290,10 250,0 205,11 160,0 115,10 70,0 30,11"
          fill="url(#header-edge)"
        />
      </svg>
    </header>
  );
}
