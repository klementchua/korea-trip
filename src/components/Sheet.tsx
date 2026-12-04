import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/*
 * Sheets and viewers push a history entry so the Android back button closes the top-most one.
 * A module-level stack makes sure only the top handler runs on each popstate.
 */
const stack: Array<() => void> = [];
let ignorePops = 0;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorePops > 0) {
      ignorePops--;
      return;
    }
    stack.pop()?.();
  });
}

export function useBackClose(onClose: () => void): void {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    const handler = () => ref.current();
    stack.push(handler);
    history.pushState({ sheet: true }, '');
    return () => {
      const i = stack.lastIndexOf(handler);
      if (i !== -1) {
        // closed by the UI rather than by the back button: drop our history entry
        stack.splice(i, 1);
        ignorePops++;
        history.back();
      }
    };
  }, []);
}

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ title, subtitle, onClose, children }: Props) {
  useBackClose(onClose);
  return (
    <div className="fixed inset-0 z-40 flex items-end" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <div
        className="animate-sheet-up relative mx-auto flex max-h-[90dvh] w-full max-w-md flex-col bg-page"
        style={{ clipPath: 'polygon(0 18px, 24px 0, calc(100% - 24px) 0, 100% 18px, 100% 100%, 0 100%)' }}
      >
        <div className="flex items-start gap-2 px-5 pt-6 pb-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl leading-tight font-bold">{title}</h2>
            {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="bg-seoul-3 text-ink grid size-11 shrink-0 place-items-center"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-[calc(1.5rem+var(--safe-bottom))]">{children}</div>
      </div>
    </div>
  );
}
