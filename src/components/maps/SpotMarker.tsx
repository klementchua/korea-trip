import { Icon } from '../Icon';
import type { LabelPos } from './cityLayout';

export const LABEL_CLASS: Record<LabelPos, string> = {
  below: 'top-full left-1/2 -mt-[5px] -translate-x-1/2',
  above: 'bottom-full left-1/2 -mb-[5px] -translate-x-1/2',
  right: 'left-full top-1/2 -ml-[6px] -translate-y-1/2',
  left: 'right-full top-1/2 -mr-[6px] -translate-y-1/2',
};

interface Props {
  label: string;
  collected: boolean;
  onOpen: () => void;
  labelPos: LabelPos;
}

/** Hexagon "island" pin. 44px button centred on the position. */
export function SpotMarker({ label, collected, onOpen, labelPos }: Props) {
  return (
    <button
      onClick={onOpen}
      aria-label={`${label}${collected ? ', has photos' : ''}`}
      className="absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
    >
      <svg viewBox="0 0 40 40" className={`size-10`} aria-hidden>
        <polygon points="20,3 35,11 35,29 20,37 5,29 5,11" fill="#2b1d3a" opacity="0.22" transform="translate(1.5 2.5)" />
        <polygon
          points="20,3 35,11 35,29 20,37 5,29 5,11"
          fill={collected ? '#ffe27a' : '#fff7fa'}
          stroke="#2b1d3a"
          strokeWidth="2.5"
          strokeLinejoin="miter"
        />
        <polygon points="20,3 35,11 20,20 5,11" fill="#ffffff" opacity={collected ? 0.45 : 0.6} />
        {!collected && <polygon points="20,20 35,29 20,37 5,29" fill="#f2b8cc" opacity="0.7" />}
      </svg>
      {collected && (
        <span className="text-ink absolute">
          <Icon name="check" size={18} />
        </span>
      )}
      <span
        className={`text-ink pointer-events-none absolute text-[10px] leading-3 font-bold whitespace-nowrap ${LABEL_CLASS[labelPos]}`}
        style={{ textShadow: '0 0 3px #fff7fa, 0 0 3px #fff7fa, 0 0 3px #fff7fa, 0 0 2px #fff7fa' }}
      >
        {label}
      </span>
    </button>
  );
}
