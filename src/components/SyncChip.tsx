import type { SyncStatus } from '../sync/engine';
import { Icon } from './Icon';

interface Props {
  status: SyncStatus;
  pending: number;
  onJoin: () => void;
  onRetry: () => void;
}

export function SyncChip({ status, pending, onJoin, onRetry }: Props) {
  let label = 'Synced';
  let icon: 'cloud' | 'cloud-off' = 'cloud';
  let action: (() => void) | undefined;
  let tone = 'bg-seoul-3 text-muted';

  switch (status) {
    case 'disabled':
      label = 'Local only';
      icon = 'cloud-off';
      break;
    case 'needs-join':
      label = 'Join trip';
      icon = 'cloud-off';
      action = onJoin;
      tone = 'bg-sun text-ink';
      break;
    case 'syncing':
      label = 'Syncing';
      break;
    case 'offline':
      label = pending ? `Offline, ${pending} waiting` : 'Offline';
      icon = 'cloud-off';
      break;
    case 'error':
      label = 'Retry sync';
      icon = 'cloud-off';
      action = onRetry;
      tone = 'bg-sun text-ink';
      break;
    case 'idle':
      if (pending) label = `${pending} waiting`;
      break;
  }

  const body = (
    <span className={`${tone} flex h-8 items-center gap-1.5 px-2.5 text-xs font-bold`}>
      <Icon name={icon} size={16} />
      {label}
    </span>
  );

  return action ? (
    <button onClick={action} className="flex min-h-11 items-center">
      {body}
    </button>
  ) : (
    <div className="flex min-h-11 items-center" role="status">
      {body}
    </div>
  );
}
