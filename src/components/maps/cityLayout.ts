import { CITY_BY_ID, SHORT_LABELS, SPOTS } from '../../data/spots';
import { buildBoard, cellsInside, dilate, hexKey, snapToCells, type Board } from '../../lib/hexGrid';
import { projectPoints, VIEW_H, VIEW_W, type Placed } from '../../lib/projection';
import type { CityId, Spot } from '../../types';

export const SEA = '#a9cbe8';
const HEX_SIZE = 44;

export type LabelPos = 'below' | 'above' | 'left' | 'right';

export interface CityLayout {
  spots: { spot: Spot; placed: Placed; label: string; labelPos: LabelPos }[];
  board: Board;
}

const cache = new Map<CityId, CityLayout>();

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

function labelRect(pos: LabelPos, cx: number, cy: number, w: number, gap: number): Rect {
  const h = 12;
  switch (pos) {
    case 'below':
      return { x0: cx - w / 2, x1: cx + w / 2, y0: cy + gap + 1, y1: cy + gap + 1 + h };
    case 'above':
      return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - gap - 1 - h, y1: cy - gap - 1 };
    case 'right':
      return { x0: cx + gap, x1: cx + gap + w, y0: cy - h / 2, y1: cy + h / 2 };
    case 'left':
      return { x0: cx - gap - w, x1: cx - gap, y0: cy - h / 2, y1: cy + h / 2 };
  }
}

/** Greedy label placement: for each marker (top to bottom) pick the side that collides least. */
export function placeLabels(
  items: { id: string; label: string; x: number; y: number }[],
  { charW = 5.6, gap = 16 }: { charW?: number; gap?: number } = {},
): Map<string, LabelPos> {
  const markers: Rect[] = items.map((i) => ({ x0: i.x - 20, x1: i.x + 20, y0: i.y - 20, y1: i.y + 20 }));
  const placed: Rect[] = [];
  const out = new Map<string, LabelPos>();
  const order = [...items].sort((a, b) => a.y - b.y);
  for (const it of order) {
    const w = it.label.length * charW + 6;
    let best: LabelPos = 'below';
    let bestCost = Infinity;
    for (const pos of ['below', 'above', 'right', 'left'] as LabelPos[]) {
      const r = labelRect(pos, it.x, it.y, w, gap);
      let cost = 0;
      for (const o of placed) cost += overlap(r, o) * 4;
      for (const m of markers) cost += overlap(r, m) * 2;
      if (r.x0 < 2) cost += (2 - r.x0) * 400;
      if (r.x1 > VIEW_W - 2) cost += (r.x1 - VIEW_W + 2) * 400;
      if (r.y0 < 2 || r.y1 > VIEW_H - 2) cost += 400;
      if (pos !== 'below') cost += 1; // mild preference for below
      if (cost < bestCost) {
        bestCost = cost;
        best = pos;
      }
    }
    placed.push(labelRect(best, it.x, it.y, w, gap));
    out.set(it.id, best);
  }
  return out;
}

/** Deterministic and cheap enough to compute once per city per session. */
export function getCityLayout(cityId: CityId): CityLayout {
  const hit = cache.get(cityId);
  if (hit) return hit;

  const city = CITY_BY_ID[cityId];
  const spots = SPOTS.filter((s) => s.cityId === cityId);
  const anchors = projectPoints(spots, 50);
  // every spot sits on its own hex, nearest to where it really is
  const cells = snapToCells(anchors, cellsInside(HEX_SIZE, { width: VIEW_W, height: VIEW_H }));
  const placed: Placed[] = anchors.map((anchor, i) => ({ anchor, display: { x: cells[i].x, y: cells[i].y } }));

  // land is the occupied hexes plus one ring around them, all fully inside the viewport
  const inside = new Set(cellsInside(HEX_SIZE, { width: VIEW_W, height: VIEW_H }).map((c) => hexKey(c.q, c.r)));
  const land = new Set([...dilate(cells, 1)].filter((k) => inside.has(k)));
  const board = buildBoard({
    width: VIEW_W,
    height: VIEW_H,
    size: HEX_SIZE,
    isLand: (q, r) => land.has(hexKey(q, r)),
    palette: city.palette,
    sea: SEA,
    seed: cityId,
  });

  const labels = placeLabels(
    spots.map((spot, i) => ({
      id: spot.id,
      label: SHORT_LABELS[spot.id] ?? spot.name,
      x: placed[i].display.x,
      y: placed[i].display.y,
    })),
  );

  const layout: CityLayout = {
    spots: spots.map((spot, i) => ({
      spot,
      placed: placed[i],
      label: SHORT_LABELS[spot.id] ?? spot.name,
      labelPos: labels.get(spot.id) ?? 'below',
    })),
    board,
  };
  cache.set(cityId, layout);
  return layout;
}
