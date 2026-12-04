import { hashString, mulberry32 } from './rng';

/** Pointy-top axial hex grid, Catan style. `size` is the circumradius. */
export interface Hex {
  q: number;
  r: number;
}

export interface HexTile extends Hex {
  x: number;
  y: number;
  kind: 'land' | 'sea';
}

export interface BoardPath {
  fill: string;
  d: string;
}

export interface Board {
  size: number;
  tiles: HexTile[];
  /** one merged path per colour: a whole board is a handful of DOM nodes */
  paths: BoardPath[];
}

const SQRT3 = Math.sqrt(3);
/** how much of the hex is drawn; the rest is the gap between tiles */
const INSET = 0.93;

export const hexKey = (q: number, r: number) => `${q},${r}`;

export function hexToPixel(q: number, r: number, size: number): { x: number; y: number } {
  return { x: size * SQRT3 * (q + r / 2), y: size * 1.5 * r };
}

export function pixelToHex(x: number, y: number, size: number): Hex {
  const fq = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
  const fr = ((2 / 3) * y) / size;
  // cube rounding
  const fs = -fq - fr;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq);
  const dr = Math.abs(r - fr);
  const ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return { q, r };
}

export function hexDistance(a: Hex, b: Hex): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

const DIRS: Hex[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export const hexNeighbors = (h: Hex): Hex[] => DIRS.map((d) => ({ q: h.q + d.q, r: h.r + d.r }));

function hexPath(x: number, y: number, size: number): string {
  const s = size * INSET;
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    d += `${i ? 'L' : 'M'}${(x + s * Math.cos(a)).toFixed(1)} ${(y + s * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** All hexes within `radius` steps of any seed hex. */
export function dilate(seeds: Hex[], radius: number): Set<string> {
  const out = new Set<string>();
  for (const s of seeds) {
    for (let dq = -radius; dq <= radius; dq++) {
      for (let dr = Math.max(-radius, -dq - radius); dr <= Math.min(radius, -dq + radius); dr++) {
        out.add(hexKey(s.q + dq, s.r + dr));
      }
    }
  }
  return out;
}

export interface BoardOptions {
  width: number;
  height: number;
  size: number;
  isLand: (q: number, r: number, x: number, y: number) => boolean;
  palette: string[];
  /** colour of the sea ring around the land */
  sea: string;
  seed: string;
  /** land hexes that get a fixed fill (e.g. highlighted city tiles) */
  overrides?: Map<string, string>;
}

/**
 * Lays hexes over the viewport, keeps the land, rings it with one row of sea, and fills any
 * sea pocket the flood fill can't reach from the border (so islands never get holes).
 */
export function buildBoard(opts: BoardOptions): Board {
  const { width, height, size, isLand, palette, sea, seed, overrides } = opts;
  const rand = mulberry32(hashString(seed));

  const rMax = Math.ceil(height / (size * 1.5)) + 1;
  const all: { q: number; r: number; x: number; y: number }[] = [];
  for (let r = -1; r <= rMax; r++) {
    const qMin = Math.floor(-r / 2) - 1;
    const qMax = Math.ceil(width / (size * SQRT3) - r / 2) + 1;
    for (let q = qMin; q <= qMax; q++) {
      const { x, y } = hexToPixel(q, r, size);
      if (x < -size || x > width + size || y < -size || y > height + size) continue;
      all.push({ q, r, x, y });
    }
  }

  const land = new Set<string>();
  for (const h of all) if (isLand(h.q, h.r, h.x, h.y)) land.add(hexKey(h.q, h.r));

  // flood the outside through non-land cells; unreached non-land cells are enclosed pockets
  const inGrid = new Set(all.map((h) => hexKey(h.q, h.r)));
  const outside = new Set<string>();
  const stack: Hex[] = all
    .filter((h) => !land.has(hexKey(h.q, h.r)) && (h.x < size || h.x > width - size || h.y < size || h.y > height - size))
    .map(({ q, r }) => ({ q, r }));
  for (const s of stack) outside.add(hexKey(s.q, s.r));
  while (stack.length) {
    const h = stack.pop()!;
    for (const n of hexNeighbors(h)) {
      const k = hexKey(n.q, n.r);
      if (!inGrid.has(k) || land.has(k) || outside.has(k)) continue;
      outside.add(k);
      stack.push(n);
    }
  }
  for (const h of all) {
    const k = hexKey(h.q, h.r);
    if (!land.has(k) && !outside.has(k)) land.add(k);
  }

  const tiles: HexTile[] = [];
  const byFill = new Map<string, string>();
  const add = (fill: string, d: string) => byFill.set(fill, (byFill.get(fill) ?? '') + d);

  for (const h of all) {
    const k = hexKey(h.q, h.r);
    if (land.has(k)) {
      tiles.push({ ...h, kind: 'land' });
      add(overrides?.get(k) ?? palette[Math.floor(rand() * palette.length) % palette.length], hexPath(h.x, h.y, size));
    } else if (hexNeighbors(h).some((n) => land.has(hexKey(n.q, n.r)))) {
      tiles.push({ ...h, kind: 'sea' });
      add(sea, hexPath(h.x, h.y, size));
    }
  }
  return { size, tiles, paths: [...byFill].map(([fill, d]) => ({ fill, d })) };
}

export interface Bounds {
  width: number;
  height: number;
}

/** Hex centres whose whole tile sits inside the viewport. */
export function cellsInside(size: number, { width, height }: Bounds): HexTile[] {
  const mx = (SQRT3 / 2) * size;
  const out: HexTile[] = [];
  for (let r = 0; r * size * 1.5 <= height; r++) {
    for (let q = -Math.ceil(r / 2) - 1; q <= Math.ceil(width / (size * SQRT3)); q++) {
      const { x, y } = hexToPixel(q, r, size);
      if (x >= mx && x <= width - mx && y >= size && y <= height - size) out.push({ q, r, x, y, kind: 'land' });
    }
  }
  return out;
}

/** Min-cost assignment of n rows to m >= n columns (Hungarian / potentials). Returns the column per row. */
function assign(cost: number[][], m: number): number[] {
  const n = cost.length;
  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(m + 1).fill(0);
  const p = new Array<number>(m + 1).fill(0);
  const way = new Array<number>(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(m + 1).fill(Infinity);
    const used = new Array<boolean>(m + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;
      for (let j = 1; j <= m; j++) {
        if (used[j]) continue;
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }
      for (let j = 0; j <= m; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else minv[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0);
  }
  const out = new Array<number>(n).fill(0);
  for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1;
  return out;
}

/**
 * Snaps each point to its own hex cell, minimising the total squared displacement so the
 * layout keeps its geography and no two points share a tile.
 */
export function snapToCells(points: { x: number; y: number }[], cells: HexTile[]): HexTile[] {
  const cost = points.map((p) => cells.map((c) => (p.x - c.x) ** 2 + (p.y - c.y) ** 2));
  return assign(cost, cells.length).map((j) => cells[j]);
}
