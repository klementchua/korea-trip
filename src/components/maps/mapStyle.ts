import type { StyleSpecification } from 'maplibre-gl';
import type { CityDef } from '../../types';

const LINE = ['LineString', 'MultiLineString'];
const POLY = ['Polygon', 'MultiPolygon'];

const TILES = {
  type: 'vector' as const,
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenFreeMap © OpenMapTiles © OpenStreetMap',
};
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/** Country overview. Same pastel language, no building extrusion. */
export function koreaStyle(): StyleSpecification {
  const land = '#fff7fa';
  const park = '#cfe8c4';
  const water = '#a9cbe8';
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: { openmaptiles: TILES },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': land } },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': park, 'fill-opacity': 0.9 },
      },
      {
        id: 'wood',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['wood', 'grass'], true, false],
        paint: { 'fill-color': park, 'fill-opacity': 0.55 },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        filter: ['match', ['geometry-type'], POLY, true, false],
        paint: { 'fill-color': water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        filter: ['match', ['geometry-type'], LINE, true, false],
        paint: {
          'line-color': water,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.6, 10, 2],
        },
      },
      {
        id: 'road-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'all',
          ['match', ['geometry-type'], LINE, true, false],
          ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#2b1d3a',
          'line-opacity': 0.28,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.6, 10, 3],
        },
      },
      {
        id: 'road',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'all',
          ['match', ['geometry-type'], LINE, true, false],
          ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#fff',
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 10, 1.6],
        },
      },
    ],
  };
}

/** Flat pastel OpenFreeMap style. Buildings extrude into blocks once you zoom in. */
export function cityStyle(city: CityDef): StyleSpecification {
  const park = city.palette[0];
  const block = city.palette[1];
  const land = '#fff7fa';
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: { openmaptiles: TILES },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': land } },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': park, 'fill-opacity': 0.85 },
      },
      {
        id: 'wood',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        minzoom: 8,
        filter: ['match', ['get', 'class'], ['wood', 'grass'], true, false],
        paint: { 'fill-color': park, 'fill-opacity': 0.55 },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        filter: ['match', ['geometry-type'], POLY, true, false],
        paint: { 'fill-color': city.water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        filter: ['match', ['geometry-type'], LINE, true, false],
        paint: {
          'line-color': city.water,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.6, 14, 3],
        },
      },
      {
        id: 'road-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'all',
          ['match', ['geometry-type'], LINE, true, false],
          ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#2b1d3a',
          'line-opacity': 0.28,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 16, 8],
        },
      },
      {
        id: 'road',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'all',
          ['match', ['geometry-type'], LINE, true, false],
          ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#fff',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.3, 16, 5],
        },
      },
      {
        id: 'buildings-flat',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 12,
        maxzoom: 13.6,
        paint: { 'fill-color': block, 'fill-opacity': 0.8 },
      },
      {
        id: 'buildings',
        type: 'fill-extrusion',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13.5,
        paint: {
          'fill-extrusion-color': block,
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13.5,
            0,
            14.2,
            ['coalesce', ['get', 'render_height'], 12],
          ],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92,
        },
      },
      {
        id: 'water-label',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'water_name',
        minzoom: 11,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'symbol-placement': 'line',
        },
        paint: {
          'text-color': '#6b5878',
          'text-halo-color': land,
          'text-halo-width': 1.2,
        },
      },
      {
        id: 'neighbourhoods',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 12,
        filter: ['match', ['get', 'class'], ['neighbourhood', 'suburb'], true, false],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
        },
        paint: {
          'text-color': '#6b5878',
          'text-halo-color': land,
          'text-halo-width': 1.2,
        },
      },
    ],
  };
}
