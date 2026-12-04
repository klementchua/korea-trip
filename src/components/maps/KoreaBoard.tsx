import { useEffect, useRef } from 'react';
import { LngLatBounds, Map as MapLibreMap, Marker } from 'maplibre-gl';
import { CITIES } from '../../data/spots';
import type { CityId } from '../../types';
import './maplibreSetup';
import { koreaStyle } from './mapStyle';

/** Extra degrees around the city pins so the coastline isn't cropped to the markers. */
const BOUNDS_PAD = { west: 0.7, south: 0.45, east: 0.4, north: 0.3 };

const LABEL: Record<CityId, string> = {
  dmz: 'bottom-full left-1/2 mb-0.5 -translate-x-1/2',
  seoul: 'right-full top-1/2 mr-1 -translate-y-1/2',
  suwon: 'top-full left-1/2 mt-0.5 -translate-x-1/2',
  gyeongju: 'right-full top-1/2 mr-1 -translate-y-1/2',
  ulsan: 'left-full top-1/2 ml-1 -translate-y-1/2',
  busan: 'top-full left-1/2 mt-0.5 -translate-x-1/2',
};

interface Props {
  /** done / total spots per region */
  progress: Record<CityId, { done: number; total: number }>;
  onOpen: (id: CityId) => void;
}

function koreaBounds() {
  const bounds = new LngLatBounds();
  for (const city of CITIES) bounds.extend([city.lng, city.lat]);
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  bounds.extend([sw.lng - BOUNDS_PAD.west, sw.lat - BOUNDS_PAD.south]);
  bounds.extend([ne.lng + BOUNDS_PAD.east, ne.lat + BOUNDS_PAD.north]);
  return bounds;
}

function createCityToken(label: string, labelClass: string, fill: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'city-token';
  button.innerHTML = `
    <svg class="city-hex" viewBox="0 0 40 40" aria-hidden="true">
      <polygon points="20,3 35,11 35,29 20,37 5,29 5,11" fill="#2b1d3a" opacity="0.22" transform="translate(1.5 2.5)"/>
      <polygon class="city-hex-fill" points="20,3 35,11 35,29 20,37 5,29 5,11" fill="${fill}" stroke="#2b1d3a" stroke-width="2.5"/>
    </svg>
    <span data-role="count"></span>
    <svg class="city-tick" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="5,12 10,17 19,7" fill="none" stroke="#2b1d3a" stroke-width="2.5" stroke-linejoin="miter"/>
    </svg>
  `;
  const name = document.createElement('span');
  name.className = `text-ink pointer-events-none absolute text-[11px] leading-3 font-bold whitespace-nowrap ${labelClass}`;
  name.style.textShadow = '0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff, 0 0 2px #fff';
  name.textContent = label;
  button.append(name);
  return button;
}

function paintToken(button: HTMLButtonElement, label: string, done: number, total: number) {
  const complete = total > 0 && done === total;
  button.dataset.complete = complete ? '1' : '0';
  button.setAttribute('aria-label', `${label}, ${done} of ${total} spots`);
  const count = button.querySelector<HTMLElement>('[data-role="count"]');
  if (count) count.textContent = `${done}/${total}`;
}

export function KoreaBoard({ progress, onOpen }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const tokens = useRef(new globalThis.Map<CityId, HTMLButtonElement>());
  const openRef = useRef(onOpen);
  openRef.current = onOpen;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const map = new MapLibreMap({
      container: el,
      style: koreaStyle(),
      bounds: koreaBounds(),
      fitBoundsOptions: { padding: 28, maxZoom: 7 },
      interactive: false,
      attributionControl: { compact: true },
    });
    map.on('load', () => map.resize());

    for (const city of CITIES) {
      const button = createCityToken(city.label, LABEL[city.id], city.palette[0]);
      button.addEventListener('click', () => openRef.current(city.id));
      new Marker({ element: button, anchor: 'center' }).setLngLat([city.lng, city.lat]).addTo(map);
      tokens.current.set(city.id, button);
    }

    return () => {
      tokens.current.clear();
      map.remove();
    };
  }, []);

  const progressKey = CITIES.map((c) => `${c.id}:${progress[c.id].done}/${progress[c.id].total}`).join('|');
  useEffect(() => {
    for (const city of CITIES) {
      const button = tokens.current.get(city.id);
      if (!button) continue;
      const { done, total } = progress[city.id];
      paintToken(button, city.label, done, total);
    }
  }, [progressKey, progress]);

  return (
    <div className="border-ink/10 relative h-[calc(100dvh-19rem)] min-h-[340px] overflow-hidden border-2">
      <div ref={host} className="h-full w-full" />
    </div>
  );
}
