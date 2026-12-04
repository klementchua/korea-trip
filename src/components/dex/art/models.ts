import type { Box } from './voxel';

const b = (x: number, y: number, z: number, w: number, d: number, h: number, c: string): Box => ({ x, y, z, w, d, h, c });
/** flat colour on top of a surface: a box that is basically only its top face */
const inlay = (x: number, y: number, z: number, w: number, d: number, c: string): Box => b(x, y, z, w, d, 0.05, c);

const WHITE = '#f4eee6';
const DARK = '#3b2f4a';
const COAL = '#2e2a38';
const RED = '#d6452f';
const DEEP_RED = '#a82d22';
const GREEN = '#6fae52';
const LEAF = '#8cc66a';
const GOLD = '#e0a145';
const BROWN = '#8a4a22';
const WOOD = '#d9b27a';
const NOODLE = '#f2e2b3';
const RICE = '#fbf7ef';
const YOLK = '#f7b733';
const STEAM = '#efe9f5';

const plate = (x: number, y: number, w: number, d: number, c = WHITE): Box => b(x, y, 0, w, d, 1, c);

const steam = (x: number, y: number, z: number): Box[] => [
  b(x, y, z, 0.6, 0.6, 1.2, STEAM),
  b(x + 0.5, y + 0.3, z + 1.4, 0.6, 0.6, 1.2, STEAM),
  b(x, y + 0.5, z + 2.8, 0.6, 0.6, 1.2, STEAM),
];

const chopsticks = (x: number, y: number, z: number): Box[] => [
  b(x, y, z, 9, 0.5, 0.5, WOOD),
  b(x + 1, y + 1.2, z, 9, 0.5, 0.5, WOOD),
];

/** round-ish bowl: foot + body + contents sitting just above the rim */
const bowl = (body: string, contents: string, bodyH = 3, contentsH = 0.5): Box[] => [
  b(3, 3, 0, 6, 6, 0.8, DARK),
  b(1, 1, 0.8, 10, 10, bodyH, body),
  b(2, 2, 0.8 + bodyH, 8, 8, contentsH, contents),
];

export const MODELS: Record<string, Box[]> = {
  tteokbokki: [
    plate(1, 1, 10, 10),
    b(2, 2, 1, 8, 8, 0.6, RED),
    b(3, 3, 1.6, 1, 3, 1.4, '#f7e6cf'),
    b(5, 3, 1.6, 1, 3, 1.4, '#f7e6cf'),
    b(7, 4, 1.6, 3, 1, 1.4, '#f7e6cf'),
    b(4, 7, 1.6, 3, 1, 1.4, '#f7e6cf'),
    b(8, 6, 1.6, 1, 3, 1.4, '#f7e6cf'),
    b(6, 6, 1.6, 1.8, 1.8, 1, '#f2d9a8'),
    b(3, 6, 1.6, 1, 1, 0.6, GREEN),
    b(9, 3, 1.6, 0.8, 0.8, 0.6, GREEN),
  ],
  pancake: [
    plate(1, 1, 10, 10),
    b(2, 2, 1, 8, 8, 1, GOLD),
    b(3, 3, 2, 6, 6, 0.6, '#c9822f'),
    inlay(4, 4, 2.65, 1, 1, GREEN),
    inlay(7, 5, 2.65, 1, 1, GREEN),
    inlay(5, 7, 2.65, 1, 1, GREEN),
    inlay(6, 3, 2.65, 1, 1, RED),
  ],
  gimbap: [
    plate(1, 1, 10, 10),
    ...[
      [2, 2],
      [5.2, 2],
      [2, 5.2],
      [5.2, 5.2],
    ].flatMap(([x, y]) => [
      b(x, y, 1, 2.4, 2.4, 2, COAL),
      inlay(x + 0.3, y + 0.3, 3, 1.8, 1.8, RICE),
      inlay(x + 0.8, y + 0.8, 3.05, 0.8, 0.8, '#f08a24'),
    ]),
    b(8.4, 8.4, 1, 2, 2, 1.5, DARK),
    inlay(8.8, 8.8, 2.5, 1.2, 1.2, YOLK),
  ],
  fish: [
    b(0, 2, 0, 12, 8, 1, WHITE),
    ...[0, 1, 2, 3, 4].map((i) => b(2 + i * 1.4, 3, 1, 2.2, 4, 0.9 + i * 0.35, i % 2 ? '#fde4dc' : '#f7a58a')),
    b(9.5, 6.5, 1, 1.4, 1.4, 1.2, GREEN),
    b(2, 7.2, 1, 3, 1, 0.5, '#fff'),
  ],
  octopus: [
    plate(1, 1, 10, 10),
    ...[
      [2, 2],
      [2, 4.2],
      [3, 6.4],
      [5.2, 7.2],
      [7.4, 6.2],
      [8, 4],
      [7.2, 2],
      [5, 1.8],
    ].flatMap(([x, y]) => [b(x, y, 1, 1.8, 1.8, 1.2, '#b05a8a'), inlay(x + 0.5, y + 0.5, 2.2, 0.8, 0.8, '#e8b8d2')]),
    b(4.5, 4.5, 1, 3, 3, 1.2, DARK),
    inlay(5, 5, 2.2, 2, 2, DEEP_RED),
    inlay(5.4, 5.4, 2.25, 0.6, 0.6, '#fff'),
  ],
  noodles: [
    ...bowl(WHITE, '#e8c98b'),
    ...[0, 1, 2, 3].map((i) => b(2.4 + i * 1.9, 2.4, 4.3, 0.9, 7.2, 0.4, NOODLE)),
    b(6.4, 6.4, 4.3, 1.8, 1.8, 0.7, GREEN),
    b(3.2, 3.2, 4.3, 1.8, 1.4, 0.7, YOLK),
    ...steam(4, 4, 5),
  ],
  coldnoodles: [
    ...bowl('#cfd8e8', '#f4f1ea', 3.2, 0.4),
    b(3, 3, 4.4, 6, 6, 1, NOODLE),
    b(2.4, 7, 4.4, 1.5, 1.5, 1.4, '#e6f3fb'),
    b(8, 2.4, 4.4, 1.5, 1.5, 1.3, '#e6f3fb'),
    b(6, 3.5, 5.4, 2.2, 2.2, 0.8, '#fff8e6'),
    inlay(6.6, 4.1, 6.2, 1, 1, YOLK),
    b(3.5, 3.5, 5.4, 2.6, 1.4, 0.6, GREEN),
    b(5, 6, 5.4, 1.6, 1.6, 0.8, RED),
  ],
  hotteok: [
    b(2, 2, 0, 8, 8, 0.8, WHITE),
    b(2.5, 3, 0.8, 7, 6, 1.8, '#d9923f'),
    b(3, 2.5, 0.8, 6, 7, 1.8, '#d9923f'),
    b(3, 3, 2.6, 6, 6, 0.6, GOLD),
    inlay(4, 4, 3.25, 4, 4, '#7a4520'),
    inlay(5, 5, 3.3, 1.2, 1.2, '#c9822f'),
    ...steam(9, 9, 1.5),
  ],
  fishbread: [
    b(2, 3.5, 0.6, 8, 5, 3, '#d9923f'),
    b(3, 3, 0.6, 5, 6, 3, '#d9923f'),
    b(0, 4.5, 1, 2, 3, 2, '#c9822f'),
    b(0, 3.7, 1.4, 1, 4.6, 2.4, '#c9822f'),
    b(9.8, 5.3, 2, 0.5, 0.9, 0.9, COAL),
    inlay(3, 4, 3.65, 0.8, 4, '#b8782c'),
    inlay(4.6, 4, 3.65, 0.8, 4, '#b8782c'),
    inlay(6.2, 4, 3.65, 0.8, 4, '#b8782c'),
    b(0, 1.5, 0, 12, 9, 0.6, '#e8dcc8'),
  ],
  ribs: [
    b(0, 0, 0, 12, 12, 1, DARK),
    ...[1.2, 4.4, 7.6].flatMap((y) => [
      b(1.5, y, 1, 7.5, 2.4, 1.6, BROWN),
      inlay(2, y + 0.4, 2.6, 6.5, 1.6, '#b5662c'),
      b(9, y + 0.7, 1.3, 2.4, 1, 0.9, WHITE),
    ]),
  ],
  chicken: [
    plate(0.5, 0.5, 11, 11),
    b(2, 2, 1, 4, 4, 3, '#c97b24'),
    inlay(2.5, 2.5, 4.05, 3, 3, GOLD),
    b(6.4, 3, 1, 3, 3, 2.4, '#d58a2f'),
    b(9.4, 4, 1.4, 1.8, 1, 1, WHITE),
    b(3, 7, 1, 3, 2.5, 2.2, '#d58a2f'),
    b(1.4, 7.8, 1.4, 1.6, 1, 1, WHITE),
    b(8, 8, 1, 2.2, 2.2, 1.5, DEEP_RED),
  ],
  pastry: [
    b(0.5, 0.5, 0, 11, 11, 0.8, '#e8dcc8'),
    ...[
      [1.5, 1.5],
      [6.5, 1.5],
      [4, 6.5],
    ].flatMap(([x, y]) => [b(x, y, 0.8, 3.6, 3.6, 1.3, '#d9923f'), b(x + 0.5, y + 0.5, 2.1, 2.6, 2.6, 0.9, GOLD)]),
    inlay(4.6, 7.1, 3.0, 1.6, 1.6, '#6b2b2f'),
  ],
  ssam: [
    plate(0.5, 0.5, 11, 11),
    b(1, 1, 1, 10, 10, 0.6, GREEN),
    b(2, 2, 1.6, 8, 8, 0.6, LEAF),
    b(3, 3, 2.2, 3, 3, 1.5, RICE),
    b(6.2, 3, 2.2, 3, 3, 1.2, BROWN),
    b(3, 7, 2.2, 2, 2, 1, '#6b3a1f'),
    inlay(3.3, 7.3, 3.25, 1.4, 1.4, RED),
    b(7, 7, 2.2, 2, 2, 1, RED),
  ],
  soup: [
    b(3, 3, 0, 6, 6, 0.8, COAL),
    b(1, 1, 0.8, 10, 10, 3.2, COAL),
    b(0, 4.5, 2, 1, 3, 1, COAL),
    b(11, 4.5, 2, 1, 3, 1, COAL),
    b(2, 2, 4, 8, 8, 0.4, '#f1e3d0'),
    b(3, 3, 4.4, 3, 2, 0.5, '#f3c4b4'),
    b(6, 5.4, 4.4, 3, 2, 0.5, '#f3c4b4'),
    inlay(4, 6.4, 4.95, 1.6, 1.6, DEEP_RED),
    inlay(7, 3, 4.95, 1.2, 1.2, GREEN),
    inlay(3.5, 4.8, 4.95, 1, 1, GREEN),
    ...steam(4, 4, 5),
  ],
  skewer: [
    b(3, 3, 0, 6, 6, 5, WHITE),
    b(2.8, 2.8, 1.5, 6.4, 6.4, 1.2, RED),
    b(3.4, 3.4, 5, 5.2, 5.2, 0.3, '#e8c98b'),
    ...[
      [4, 4],
      [6, 4],
      [5, 6],
    ].flatMap(([x, y]) => [
      b(x, y, 5, 0.5, 0.5, 6, WOOD),
      b(x - 0.4, y - 0.4, 6, 1.3, 1.3, 1.2, '#f2d9a8'),
      b(x - 0.4, y - 0.4, 7.6, 1.3, 1.3, 1.2, '#f2d9a8'),
    ]),
  ],
  bbq: [
    b(0, 0, 0, 12, 12, 1, DARK),
    ...[1, 4.3, 7.6].flatMap((y) => [
      b(1.5, y, 1, 9, 2.6, 0.7, '#f1d6d0'),
      b(1.5, y, 1.7, 9, 2.6, 0.7, '#e58f8f'),
      b(1.5, y, 2.4, 9, 2.6, 0.7, '#f6e7e0'),
      b(1.5, y, 3.1, 9, 2.6, 0.7, '#e58f8f'),
    ]),
    b(10, 10.2, 1, 1.4, 1.4, 1, GREEN),
  ],
  bibimbap: [
    ...bowl(COAL, RICE, 3, 0.4),
    b(2, 2, 4.2, 2.8, 2.8, 0.7, GREEN),
    b(5.2, 2, 4.2, 2.8, 2.8, 0.7, '#f08a24'),
    b(2, 5.2, 4.2, 2.8, 2.8, 0.7, '#7a4520'),
    b(5.2, 5.2, 4.2, 2.8, 2.8, 0.7, '#e9e3a8'),
    b(8, 3.6, 4.2, 1.8, 1.8, 0.7, DEEP_RED),
    b(4, 4, 4.9, 2.4, 2.4, 0.4, '#fff'),
    b(4.7, 4.7, 5.3, 1.1, 1.1, 0.6, YOLK),
  ],
  cup: [
    b(3.5, 3.5, 0, 5, 5, 1, RED),
    b(3, 3, 1, 6, 6, 1.4, RED),
    b(2.6, 2.6, 2.4, 6.8, 6.8, 1.4, WHITE),
    b(2.4, 2.4, 3.8, 7.2, 7.2, 1.4, RED),
    b(2.8, 2.8, 5.2, 6.4, 6.4, 0.5, NOODLE),
    ...chopsticks(1.5, 4, 5.7),
    ...steam(4, 4, 6.4),
  ],
  onigiri: [
    b(2, 2, 0, 8, 8, 1.6, COAL),
    b(2.7, 2.7, 1.6, 6.6, 6.6, 1.5, RICE),
    b(3.5, 3.5, 3.1, 5, 5, 1.5, RICE),
    b(4.3, 4.3, 4.6, 3.4, 3.4, 1.5, RICE),
    b(5, 5, 6.1, 2, 2, 1, RICE),
    inlay(5.3, 5.3, 7.15, 1.4, 1.4, '#e58f8f'),
  ],
  milk: [
    b(3.5, 3.5, 0, 5, 5, 5.5, '#f6e27a'),
    b(3.4, 3.4, 1.8, 5.2, 5.2, 2.2, '#fff3b0'),
    b(4, 4, 5.5, 4, 4, 1.5, '#f6e27a'),
    b(5, 5, 7, 2, 2, 1, '#f6e27a'),
    b(4.8, 4.8, 8, 2.4, 2.4, 0.8, WHITE),
  ],
  potato: [
    b(0, 1.5, 0, 12, 9, 0.6, '#e8dcc8'),
    b(1.5, 3, 0.6, 9, 6, 2.4, '#7a3b4a'),
    b(2.5, 3.5, 3, 7, 5, 0.8, '#7a3b4a'),
    inlay(3, 4, 3.85, 6, 3, '#f5b04a'),
    inlay(4, 4.6, 3.9, 4, 1.8, '#fbd28a'),
    ...steam(9.5, 4, 3.5),
  ],
  plate: [
    plate(1, 1, 10, 10),
    b(3, 3, 1, 6, 6, 0.7, '#f7e6cf'),
    inlay(4, 4, 1.75, 4, 4, '#e8c98b'),
    inlay(5, 5, 1.8, 1.4, 1.4, GREEN),
  ],
  drink: [
    b(3.5, 2.5, 0, 5, 5, 0.6, WHITE),
    b(4, 3, 0.6, 4, 4, 5, '#f6e27a'),
    b(4.3, 3.3, 5.2, 3.4, 3.4, 0.5, '#fff3b0'),
    b(5.2, 3.9, 5.7, 1.6, 1.6, 1.6, '#f6e27a'),
    b(2, 8, 1.2, 8, 1.2, 0.5, WOOD),
  ],
  dessert: [
    plate(1, 1, 10, 10),
    b(3, 3.5, 1, 6, 5, 1.6, '#f4c4d4'),
    b(3.6, 4, 2.6, 4.8, 4, 1, '#fff'),
    inlay(5, 5.2, 3.65, 2, 1.6, RED),
    b(8.2, 2.2, 1, 1.4, 1.4, 1.6, '#6b3a1f'),
  ],
};

const GENERIC_ART = ['plate', 'drink', 'dessert'];

/** Picker order: generic stand-ins first, then the dishes that already have a model. */
export const ART_IDS = [...GENERIC_ART, ...Object.keys(MODELS).filter((id) => !GENERIC_ART.includes(id))];
