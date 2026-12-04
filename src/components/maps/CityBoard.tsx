import { memo, type ReactNode } from 'react';
import { CITY_BY_ID } from '../../data/spots';
import type { Board } from '../../lib/hexGrid';
import { VIEW_H, VIEW_W } from '../../lib/projection';
import type { CityId, Spot } from '../../types';
import { getCityLayout } from './cityLayout';
import { SpotMarker } from './SpotMarker';

export const BoardPaths = memo(function BoardPaths({ board }: { board: Board }) {
  return (
    <>
      {board.paths.map((p) => (
        <path key={p.fill} d={p.d} fill={p.fill} />
      ))}
    </>
  );
});

/** Shared frame so both boards scale identically. Children are HTML overlays in map units. */
export function BoardFrame({
  background,
  label,
  svg,
  children,
}: {
  background: string;
  label: string;
  svg: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className="border-ink/10 relative mx-auto w-full overflow-hidden border-2"
      style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}`, maxWidth: VIEW_W, background }}
    >
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="absolute inset-0 size-full" role="img" aria-label={label}>
        {svg}
      </svg>
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}

/** Positions in map units become percentages so overlays track the scaled SVG. */
export function AtMapPoint({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div
      className="absolute"
      style={{ left: `${(x / VIEW_W) * 100}%`, top: `${(y / VIEW_H) * 100}%`, width: 0, height: 0 }}
    >
      {children}
    </div>
  );
}

interface Props {
  cityId: CityId;
  collected: Set<string>;
  onOpenSpot: (spot: Spot) => void;
}

export function CityBoard({ cityId, collected, onOpenSpot }: Props) {
  const layout = getCityLayout(cityId);
  const city = CITY_BY_ID[cityId];

  return (
    <BoardFrame
      background={city.water}
      label={`${city.label} map`}
      svg={<BoardPaths board={layout.board} />}
    >
      {layout.spots.map(({ spot, placed, label, labelPos }) => (
        <AtMapPoint key={spot.id} x={placed.display.x} y={placed.display.y}>
          <SpotMarker label={label} collected={collected.has(spot.id)} labelPos={labelPos} onOpen={() => onOpenSpot(spot)} />
        </AtMapPoint>
      ))}
    </BoardFrame>
  );
}
