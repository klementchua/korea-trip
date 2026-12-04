export interface LatLng {
  lat: number;
  lng: number;
}

export interface XY {
  x: number;
  y: number;
}

export interface Placed {
  /** true projected position */
  anchor: XY;
  /** where the marker is drawn (after repulsion) */
  display: XY;
}

export const VIEW_W = 390;
export const VIEW_H = 560;
const PAD = 60;
/** minimum span in degrees (of latitude) so one- and two-spot maps don't degenerate */
const MIN_SPAN_DEG = 0.04;
export const MIN_MARKER_DIST = 52;

/**
 * Equirectangular projection fitted to the bounding box of `points`.
 * Longitude is scaled by cos(mean latitude) so distances are right at this latitude.
 */
export function projectPoints(points: LatLng[], pad = PAD): XY[] {
  if (!points.length) return [];
  const meanLat = (points.reduce((s, p) => s + p.lat, 0) / points.length) * (Math.PI / 180);
  const k = Math.cos(meanLat);
  const raw = points.map((p) => ({ x: p.lng * k, y: -p.lat }));

  let minX = Math.min(...raw.map((p) => p.x));
  let maxX = Math.max(...raw.map((p) => p.x));
  let minY = Math.min(...raw.map((p) => p.y));
  let maxY = Math.max(...raw.map((p) => p.y));

  const spanX = Math.max(maxX - minX, MIN_SPAN_DEG * k);
  const spanY = Math.max(maxY - minY, MIN_SPAN_DEG);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  minX = cx - spanX / 2;
  maxX = cx + spanX / 2;
  minY = cy - spanY / 2;
  maxY = cy + spanY / 2;

  const scale = Math.min((VIEW_W - 2 * pad) / (maxX - minX), (VIEW_H - 2 * pad) / (maxY - minY));
  const offX = (VIEW_W - (maxX - minX) * scale) / 2;
  const offY = (VIEW_H - (maxY - minY) * scale) / 2;
  return raw.map((p) => ({ x: offX + (p.x - minX) * scale, y: offY + (p.y - minY) * scale }));
}

/**
 * Deterministic relaxation: pushes markers at least MIN_MARKER_DIST apart while a weak
 * spring keeps each one near its true position.
 */
export function relax(anchors: XY[], minDist = MIN_MARKER_DIST): Placed[] {
  const pos = anchors.map((a) => ({ ...a }));
  const margin = 26;
  for (let iter = 0; iter < 80; iter++) {
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        let dx = pos[j].x - pos[i].x;
        let dy = pos[j].y - pos[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= minDist) continue;
        if (d < 0.01) {
          const a = (i * 2.399963 + j) % (Math.PI * 2); // golden-angle fallback keeps it deterministic
          dx = Math.cos(a);
          dy = Math.sin(a);
          d = 1;
        }
        const push = (minDist - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        pos[i].x -= ux * push;
        pos[i].y -= uy * push;
        pos[j].x += ux * push;
        pos[j].y += uy * push;
      }
    }
    for (let i = 0; i < pos.length; i++) {
      pos[i].x += (anchors[i].x - pos[i].x) * 0.04;
      pos[i].y += (anchors[i].y - pos[i].y) * 0.04;
      pos[i].x = Math.min(VIEW_W - margin, Math.max(margin, pos[i].x));
      pos[i].y = Math.min(VIEW_H - margin, Math.max(margin, pos[i].y));
    }
  }
  return anchors.map((anchor, i) => ({ anchor, display: pos[i] }));
}

export function placePoints(points: LatLng[]): Placed[] {
  return relax(projectPoints(points));
}
