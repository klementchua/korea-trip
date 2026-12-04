/**
 * Tiny isometric voxel renderer. A model is a list of axis-aligned boxes; each dish is rendered
 * once to an SVG string (per colour/silhouette variant) and shown through <img>, so the grid of
 * dishes costs one decoded image per card instead of hundreds of DOM nodes.
 */
export interface Box {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  c: string;
}

type Pt = [number, number];

/** 2:1 isometric: +x goes right-down, +y goes left-down, +z goes up. */
const P = (x: number, y: number, z: number): Pt => [x - y, (x + y) / 2 - z];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, target: string, t: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const EPS = 1e-6;
const behind = (a: Box, b: Box) =>
  a.x + a.w <= b.x + EPS || a.y + a.d <= b.y + EPS || a.z + a.h <= b.z + EPS;

/** Back-to-front order: a box drawn after everything it could be hidden behind. */
function paintOrder(boxes: Box[]): Box[] {
  const n = boxes.length;
  const after: number[][] = Array.from({ length: n }, () => []);
  const indeg = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && behind(boxes[i], boxes[j]) && !behind(boxes[j], boxes[i])) {
        after[i].push(j);
        indeg[j]++;
      }
    }
  }
  const key = (b: Box) => b.x + b.w / 2 + b.y + b.d / 2 + b.z + b.h / 2;
  const ready = boxes.map((_, i) => i).filter((i) => indeg[i] === 0);
  const out: Box[] = [];
  const done = new Set<number>();
  while (out.length < n) {
    if (!ready.length) {
      // cycle (rare): fall back to depth key for what's left
      const rest = boxes.map((_, i) => i).filter((i) => !done.has(i));
      rest.sort((a, b) => key(boxes[a]) - key(boxes[b]));
      ready.push(rest[0]);
      indeg[rest[0]] = 0;
    }
    ready.sort((a, b) => key(boxes[b]) - key(boxes[a])); // pop smallest key last
    const i = ready.pop()!;
    if (done.has(i)) continue;
    done.add(i);
    out.push(boxes[i]);
    for (const j of after[i]) if (--indeg[j] === 0) ready.push(j);
  }
  return out;
}

interface Tones {
  top: (c: string) => string;
  left: (c: string) => string;
  right: (c: string) => string;
}

const COLOUR: Tones = {
  top: (c) => mix(c, '#ffffff', 0.22),
  left: (c) => mix(c, '#000000', 0.06),
  right: (c) => mix(c, '#000000', 0.24),
};

/** Same blocky shape, but every dish is the same muted purple. */
const SILHOUETTE: Tones = {
  top: () => '#ddd2e6',
  left: () => '#cbbcd9',
  right: () => '#b8a7c9',
};

const poly = (pts: Pt[]) => `M${pts.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L')}Z`;

export function renderVoxel(boxes: Box[], silhouette: boolean): string {
  const tones = silhouette ? SILHOUETTE : COLOUR;
  const faces: { fill: string; d: string }[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const grow = (pts: Pt[]) => {
    for (const [x, y] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  };

  for (const b of paintOrder(boxes)) {
    const x1 = b.x + b.w;
    const y1 = b.y + b.d;
    const z1 = b.z + b.h;
    const left: Pt[] = [P(b.x, y1, z1), P(x1, y1, z1), P(x1, y1, b.z), P(b.x, y1, b.z)];
    const right: Pt[] = [P(x1, b.y, z1), P(x1, y1, z1), P(x1, y1, b.z), P(x1, b.y, b.z)];
    const top: Pt[] = [P(b.x, b.y, z1), P(x1, b.y, z1), P(x1, y1, z1), P(b.x, y1, z1)];
    for (const [fill, pts] of [
      [tones.left(b.c), left],
      [tones.right(b.c), right],
      [tones.top(b.c), top],
    ] as [string, Pt[]][]) {
      grow(pts);
      const last = faces[faces.length - 1];
      // consecutive faces of one colour share a <path>
      if (last && last.fill === fill) last.d += poly(pts);
      else faces.push({ fill, d: poly(pts) });
    }
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const size = Math.min(28, Math.max(12, Math.max(w, h) + 1.5));
  const vx = (minX + maxX) / 2 - size / 2;
  const vy = (minY + maxY) / 2 - size / 2;
  const paths = faces
    .map((f) => `<path d="${f.d}" fill="${f.fill}" stroke="${f.fill}" stroke-width=".07" stroke-linejoin="round"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${size} ${size}">${paths}</svg>`;
}

export const svgToUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
