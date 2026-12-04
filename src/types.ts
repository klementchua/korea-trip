import type { PLAYERS } from './data/players';

export type PlayerId = (typeof PLAYERS)[number];
export type CityId = 'seoul' | 'suwon' | 'gyeongju' | 'busan' | 'dmz' | 'ulsan';
export type PhotoKind = 'dish' | 'spot';

export interface Dish {
  id: string;
  nameEn: string;
  nameKo: string;
  description: string;
  hint?: string;
  artId: string;
  dare?: boolean;
}

/** A dish someone added on the trip, synced to the other phones. */
export interface CustomDish extends Dish {
  custom: true;
  createdBy?: PlayerId;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SpotIconId =
  | 'cathedral'
  | 'palace'
  | 'shrine'
  | 'temple'
  | 'gate'
  | 'fortress'
  | 'museum'
  | 'tower'
  | 'market'
  | 'fish'
  | 'campus'
  | 'observatory'
  | 'pond'
  | 'books'
  | 'memorial'
  | 'port'
  | 'grove';

export interface Spot {
  id: string;
  cityId: CityId;
  name: string;
  nameKo: string;
  blurb: string;
  icon: SpotIconId;
  lat: number;
  lng: number;
}

/** A place someone added on the trip, synced to the other phones. */
export interface CustomSpot extends Spot {
  custom: true;
  createdBy?: PlayerId;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CityDef {
  id: CityId;
  label: string;
  /** anchor tile on the Korea overview */
  lat: number;
  lng: number;
  palette: [string, string, string];
  water: string;
  tint: string;
}

export interface Photo {
  id: string;
  kind: PhotoKind;
  refId: string;
  caption?: string;
  takenBy?: PlayerId;
  /** who ate it (dish photos) */
  eaters?: PlayerId[];
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
  /** true once the blobs are on the server */
  uploaded: boolean;
  thumb?: Blob;
  full?: Blob;
}

export type OutboxOp =
  | { seq?: number; type: 'upsertPhoto'; photoId: string }
  | { seq?: number; type: 'upsertDish'; dishId: string }
  | { seq?: number; type: 'upsertSpot'; spotId: string };
