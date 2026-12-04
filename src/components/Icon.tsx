import type { ReactNode } from 'react';

export type IconName =
  | 'dex'
  | 'map'
  | 'camera'
  | 'image'
  | 'star'
  | 'check'
  | 'close'
  | 'trash'
  | 'cloud'
  | 'cloud-off'
  | 'pin'
  | 'external'
  | 'more'
  | 'download'
  | 'plus'
  | 'bowl'
  | 'back';

const paths: Record<IconName, ReactNode> = {
  dex: (
    <>
      <polygon points="3,3 11,3 11,11 3,11" />
      <polygon points="13,3 21,3 21,11 13,11" />
      <polygon points="3,13 11,13 11,21 3,21" />
      <polygon points="13,21 17,13 21,21" />
    </>
  ),
  map: (
    <>
      <polygon points="3,6 9,4 15,7 21,5 21,18 15,20 9,17 3,19" />
      <line x1="9" y1="4" x2="9" y2="17" />
      <line x1="15" y1="7" x2="15" y2="20" />
    </>
  ),
  camera: (
    <>
      <polygon points="3,8 8,8 10,5 14,5 16,8 21,8 21,19 3,19" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  image: (
    <>
      <polygon points="3,4 21,4 21,20 3,20" />
      <polygon points="5,18 10,11 14,16 16,13 19,18" />
      <circle cx="16.5" cy="8.5" r="1.5" />
    </>
  ),
  star: <polygon points="12,2.5 14.8,8.7 21.5,9.4 16.5,14 18,20.8 12,17.3 6,20.8 7.5,14 2.5,9.4 9.2,8.7" />,
  check: <polyline points="4,12 10,18 20,6" />,
  close: (
    <>
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </>
  ),
  trash: (
    <>
      <polygon points="5,7 19,7 17,21 7,21" />
      <line x1="3" y1="7" x2="21" y2="7" />
      <polyline points="9,7 10,3 14,3 15,7" />
    </>
  ),
  cloud: <polygon points="6,18 4,14 7,10 11,9 14,6 18,9 20,13 19,18" />,
  'cloud-off': (
    <>
      <polygon points="6,18 4,14 7,10 11,9 14,6 18,9 20,13 19,18" />
      <line x1="3" y1="3" x2="21" y2="21" />
    </>
  ),
  pin: (
    <>
      <polygon points="12,22 5,11 7,5 12,3 17,5 19,11" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  external: (
    <>
      <polyline points="14,3 21,3 21,10" />
      <line x1="21" y1="3" x2="10" y2="14" />
      <polyline points="18,14 18,21 3,21 3,6 10,6" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </>
  ),
  download: (
    <>
      <line x1="12" y1="3" x2="12" y2="15" />
      <polyline points="6,10 12,16 18,10" />
      <line x1="4" y1="21" x2="20" y2="21" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </>
  ),
  back: <polyline points="15,4 7,12 15,20" />,
  bowl: (
    <>
      <polygon points="3,11 21,11 18,19 6,19" />
      <line x1="9" y1="3" x2="11" y2="8" />
      <line x1="13" y1="3" x2="15" y2="8" />
    </>
  ),
};

interface Props {
  name: IconName;
  size?: number;
  filled?: boolean;
  className?: string;
}

export function Icon({ name, size = 22, filled = false, className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
