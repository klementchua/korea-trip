export type FailureKind = 'network' | 'auth' | 'other';

interface ErrLike {
  message?: string;
  code?: string;
  status?: number;
  statusCode?: string | number;
  name?: string;
}

export function classify(err: unknown): FailureKind {
  const e = (err ?? {}) as ErrLike;
  const status = Number(e.status ?? e.statusCode ?? 0);
  const msg = (e.message ?? '').toLowerCase();
  if (
    status === 0 &&
    (msg.includes('fetch') || msg.includes('network') || msg.includes('load failed') || e.name === 'AuthRetryableFetchError')
  ) {
    return 'network';
  }
  if (!navigator.onLine) return 'network';
  if (e.code === '42501' || status === 401 || status === 403 || msg.includes('row-level security') || msg.includes('not signed in') || msg.includes('jwt')) {
    return 'auth';
  }
  return 'other';
}
