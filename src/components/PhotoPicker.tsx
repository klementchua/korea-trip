import { useRef, useState } from 'react';
import { Icon } from './Icon';

interface Props {
  onFiles: (files: File[]) => Promise<void> | void;
  compact?: boolean;
}

export function PhotoPicker({ onFiles, compact }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handle(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    setBusy(true);
    setFailed(false);
    try {
      await onFiles(files);
    } catch (e) {
      console.warn(e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const btn = `bg-seoul-2 text-ink btn-press flex h-12 flex-1 items-center justify-center gap-2 font-bold ${
    busy ? 'opacity-60' : ''
  }`;

  return (
    <div>
      <div className="flex gap-3">
        <button type="button" className={btn} disabled={busy} onClick={() => cameraRef.current?.click()}>
          <Icon name="camera" /> {compact ? 'Camera' : 'Take photo'}
        </button>
        <button type="button" className={btn} disabled={busy} onClick={() => galleryRef.current?.click()}>
          <Icon name="image" /> Gallery
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => void handle(e.currentTarget)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => void handle(e.currentTarget)}
      />
      {busy && <p className="text-muted mt-2 text-sm">Saving photo...</p>}
      {failed && <p className="text-accent mt-2 text-sm">Couldn't read that photo. Try another.</p>}
    </div>
  );
}
