export const PLAYERS = ['David', 'Klement', 'Zi Xuan'] as const;

/** Names from before the rename, so already-saved photos and the saved player still match. */
const PREVIOUS_NAMES: Record<string, (typeof PLAYERS)[number]> = {
  Xidong: 'David',
  Anselmo: 'Klement',
};

export function canonicalPlayer<T extends string>(name: T): T {
  return (PREVIOUS_NAMES[name] ?? name) as T;
}
