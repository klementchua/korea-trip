import { CITIES } from '../../data/spots';
import { KOREA_OUTLINE } from '../../data/koreaOutline';
import { buildBoard, hexKey, pixelToHex, type Board } from '../../lib/hexGrid';
import { projectPoints, relax, VIEW_H, VIEW_W, type LatLng, type Placed, type XY } from '../../lib/projection';
import type { CityDef } from '../../types';
import { placeLabels, SEA, type LabelPos } from './cityLayout';

const HEX_SIZE = 17;
const TOKEN_GAP = 78;
/** greens, wheat and a little Seoul pink: the "resources" on the board */
const LAND = ['#cfe8c4', '#b9dcaa', '#e2f1d9', '#f6e2a6', '#fbefc9', '#f6c9d8'];

export interface KoreaLayout {
  board: Board;
  cities: { city: CityDef; placed: Placed; labelPos: LabelPos }[];
}

function inside(poly: XY[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

let cached: KoreaLayout | undefined;

/** Suwon and Gyeongju. The empty middle between them is shortened so the city clusters get the room. */
const NORTH = 37.26;
const SOUTH = 35.86;
const KEEP = 0.45;

function squashMiddle(points: LatLng[]): LatLng[] {
  const removed = (NORTH - SOUTH) * (1 - KEEP);
  return points.map((p) => {
    if (p.lat >= NORTH) return p;
    const lat = p.lat <= SOUTH ? p.lat + removed : NORTH - (NORTH - p.lat) * KEEP;
    return { ...p, lat };
  });
}

export function getKoreaLayout(): KoreaLayout {
  if (cached) return cached;

  const all = projectPoints(squashMiddle([...KOREA_OUTLINE, ...CITIES]), 34);
  const outline = all.slice(0, KOREA_OUTLINE.length);
  const anchors = all.slice(KOREA_OUTLINE.length);
  const placed = relax(anchors, TOKEN_GAP);

  // the hex under each true city position gets the city colour
  const overrides = new Map<string, string>();
  CITIES.forEach((c, i) => {
    const h = pixelToHex(anchors[i].x, anchors[i].y, HEX_SIZE);
    overrides.set(hexKey(h.q, h.r), c.tint);
  });

  const board = buildBoard({
    width: VIEW_W,
    height: VIEW_H,
    size: HEX_SIZE,
    isLand: (q, r, x, y) => overrides.has(hexKey(q, r)) || inside(outline, x, y),
    palette: LAND,
    sea: SEA,
    seed: 'korea',
    overrides,
  });

  const labels = placeLabels(
    CITIES.map((c, i) => ({ id: c.id, label: c.label, x: placed[i].display.x, y: placed[i].display.y })),
    { charW: 7, gap: 26 },
  );
  cached = {
    board,
    cities: CITIES.map((city, i) => ({ city, placed: placed[i], labelPos: labels.get(city.id) ?? 'below' })),
  };
  return cached;
}
