import type { CityId } from '../../types';
import { Icon } from '../Icon';
import { AtMapPoint, BoardFrame, BoardPaths } from './CityBoard';
import type { LabelPos } from './cityLayout';
import { getKoreaLayout } from './koreaLayout';

const TOKEN_LABEL: Record<LabelPos, string> = {
  below: 'top-full left-1/2 mt-0.5 -translate-x-1/2',
  above: 'bottom-full left-1/2 mb-0.5 -translate-x-1/2',
  right: 'left-full top-1/2 ml-1 -translate-y-1/2',
  left: 'right-full top-1/2 mr-1 -translate-y-1/2',
};

interface Props {
  /** done / total spots per region */
  progress: Record<CityId, { done: number; total: number }>;
  onOpen: (id: CityId, origin: { x: number; y: number }) => void;
}

export function KoreaBoard({ progress, onOpen }: Props) {
  const layout = getKoreaLayout();

  return (
    <BoardFrame
      background="#eef3fb"
      label="Map of South Korea"
      svg={
        <>
          <BoardPaths board={layout.board} />
          {layout.cities.map(({ city, placed }) =>
            Math.hypot(placed.display.x - placed.anchor.x, placed.display.y - placed.anchor.y) > 6 ? (
              <line
                key={city.id}
                x1={placed.anchor.x}
                y1={placed.anchor.y}
                x2={placed.display.x}
                y2={placed.display.y}
                stroke="#2b1d3a"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            ) : null,
          )}
        </>
      }
    >
      {layout.cities.map(({ city, placed, labelPos }) => {
        const { done, total } = progress[city.id];
        const complete = total > 0 && done === total;
        return (
          <AtMapPoint key={city.id} x={placed.display.x} y={placed.display.y}>
            <button
              onClick={() => onOpen(city.id, placed.display)}
              aria-label={`${city.label}, ${done} of ${total} spots`}
              className="btn-press absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[2.5px] border-ink text-xs font-bold"
              style={{ background: complete ? '#ffe27a' : '#fff7fa' }}
            >
              {complete ? <Icon name="check" size={20} /> : `${done}/${total}`}
              <span
                className={`text-ink pointer-events-none absolute text-[11px] leading-3 font-bold whitespace-nowrap ${TOKEN_LABEL[labelPos]}`}
                style={{ textShadow: '0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff, 0 0 2px #fff' }}
              >
                {city.label}
              </span>
            </button>
          </AtMapPoint>
        );
      })}
    </BoardFrame>
  );
}
