import { Icon, type IconName } from './Icon';

export type Tab = 'dex' | 'maps';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'dex', label: 'Food Dex', icon: 'dex' },
  { id: 'maps', label: 'Places', icon: 'map' },
];

export function BottomTabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav
      className="app-tabs border-ink/10 grid shrink-0 grid-cols-2 border-t-2 pb-[var(--safe-bottom)]"
      aria-label="Main"
    >
      {TABS.map((t) => {
        const active = t.id === tab;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            aria-current={active ? 'page' : undefined}
            className="relative flex h-16 flex-col items-center justify-center gap-0.5 text-sm font-bold"
          >
            {active && (
              <span
                aria-hidden
                className="bg-sun absolute inset-x-6 top-1.5 bottom-1.5"
                style={{ clipPath: 'polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)' }}
              />
            )}
            <span className={`relative flex flex-col items-center gap-0.5 ${active ? 'text-ink' : 'text-muted'}`}>
              <Icon name={t.icon} />
              {t.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
