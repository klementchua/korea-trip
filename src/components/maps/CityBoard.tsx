import { useEffect, useRef } from 'react';
import { LngLatBounds, Map as MapLibreMap, Marker } from 'maplibre-gl';
import { CITY_BY_ID, SHORT_LABELS } from '../../data/spots';
import type { CityId, Spot } from '../../types';
import './maplibreSetup';
import { cityStyle } from './mapStyle';
import { createSpotMarker, setSpotCollected } from './spotIcons';

interface Props {
  cityId: CityId;
  spots: Spot[];
  collected: Set<string>;
  onOpenSpot: (spot: Spot) => void;
}

const FIT = { padding: { top: 64, bottom: 96, left: 56, right: 72 }, maxZoom: 14, pitch: 28 };

/** Below this zoom pin names are hidden so other cities don't turn into a text pile. */
const FAR_ZOOM = 9.5;

function boundsOf(spots: Spot[]) {
  const bounds = new LngLatBounds();
  for (const s of spots) bounds.extend([s.lng, s.lat]);
  // one pin would collapse to a rooftop; give it a neighbourhood around the place
  if (spots.length === 1) {
    const { lng, lat } = spots[0];
    bounds.extend([lng - 0.015, lat - 0.012]);
    bounds.extend([lng + 0.015, lat + 0.012]);
  }
  return bounds;
}

export function CityBoard({ cityId, spots, collected, onOpenSpot }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markers = useRef(new globalThis.Map<string, HTMLButtonElement>());
  const markerRefs = useRef<Marker[]>([]);
  const boundsRef = useRef<LngLatBounds | null>(null);
  const spotsRef = useRef(spots);
  const openRef = useRef(onOpenSpot);
  spotsRef.current = spots;
  openRef.current = onOpenSpot;
  // every pin in Korea stays on the map; the city only decides where the camera starts
  const focusSpots = () => spotsRef.current.filter((s) => s.cityId === cityId);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const city = CITY_BY_ID[cityId];
    const bounds = boundsOf(focusSpots());
    boundsRef.current = bounds.isEmpty() ? null : bounds;

    const map = new MapLibreMap({
      container: el,
      style: cityStyle(city),
      ...(bounds.isEmpty()
        ? { center: [city.lng, city.lat] as [number, number], zoom: 12 }
        : { bounds, fitBoundsOptions: FIT }),
      pitch: 28,
      dragRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
      maxPitch: 45,
    });
    map.touchZoomRotate.disableRotation();
    map.on('load', () => map.resize());
    const syncFar = () => {
      el.dataset.far = map.getZoom() < FAR_ZOOM ? '1' : '0';
    };
    map.on('zoom', syncFar);
    map.on('load', syncFar);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [cityId]);

  const spotKey = spots.map((s) => `${s.id}:${s.lng},${s.lat}:${s.icon}:${s.name}`).join('|');
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    for (const marker of markerRefs.current) marker.remove();
    markerRefs.current = [];
    markers.current.clear();

    for (const spot of spotsRef.current) {
      const button = createSpotMarker(spot.icon, SHORT_LABELS[spot.id] ?? spot.name);
      button.addEventListener('click', () => openRef.current(spot));
      const marker = new Marker({ element: button, anchor: 'center' }).setLngLat([spot.lng, spot.lat]).addTo(map);
      markerRefs.current.push(marker);
      markers.current.set(spot.id, button);
    }

    return () => {
      for (const marker of markerRefs.current) marker.remove();
      markerRefs.current = [];
      markers.current.clear();
    };
  }, [spotKey]);

  const focusKey = spots
    .filter((s) => s.cityId === cityId)
    .map((s) => `${s.id}:${s.lng},${s.lat}`)
    .join('|');
  useEffect(() => {
    const map = mapRef.current;
    const bounds = boundsOf(focusSpots());
    boundsRef.current = bounds.isEmpty() ? null : bounds;
    if (map && !bounds.isEmpty()) map.fitBounds(bounds, { ...FIT, duration: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const collectedKey = [...collected].sort().join('\n');
  useEffect(() => {
    for (const [id, el] of markers.current) setSpotCollected(el, collected.has(id));
  }, [collectedKey, collected, spotKey]);

  function fit() {
    const map = mapRef.current;
    const bounds = boundsRef.current;
    if (!map || !bounds) return;
    map.fitBounds(bounds, FIT);
  }

  return (
    <div
      className="border-ink/10 relative h-[calc(100dvh-17rem)] min-h-[360px] overflow-hidden border-2"
      style={{ touchAction: 'none' }}
    >
      <div ref={host} className="h-full w-full" />
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          className="bg-page border-ink/15 grid size-11 place-items-center border-2 text-lg font-bold"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out"
          className="bg-page border-ink/15 grid size-11 place-items-center border-2 text-lg font-bold"
        >
          −
        </button>
        <button
          type="button"
          onClick={fit}
          aria-label="Fit all spots"
          className="bg-page border-ink/15 h-11 border-2 px-2 text-xs font-bold"
        >
          Fit
        </button>
      </div>
    </div>
  );
}
