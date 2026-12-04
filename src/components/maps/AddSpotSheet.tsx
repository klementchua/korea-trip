import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { CITY_BY_ID } from '../../data/spots';
import { addCustomSpot } from '../../db/spots';
import type { CityDef, CityId, CustomSpot, SpotIconId } from '../../types';
import { Sheet } from '../Sheet';
import './maplibreSetup';
import { cityStyle } from './mapStyle';
import { SPOT_ICON_IDS, SpotGlyph } from './spotIcons';

type Pin = { lat: number; lng: number };

function kmBetween(a: Pin, b: Pin) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function PinPicker({ city, pin, onPin }: { city: CityDef; pin: Pin | null; onPin: (pin: Pin) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onPinRef = useRef(onPin);
  const [geoError, setGeoError] = useState<string>();
  onPinRef.current = onPin;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const map = new MapLibreMap({
      container: el,
      style: cityStyle(city),
      center: [city.lng, city.lat],
      zoom: 12,
      dragRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
    });
    map.touchZoomRotate.disableRotation();
    map.on('load', () => map.resize());
    map.on('click', (e) => onPinRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
    mapRef.current = map;
    return () => {
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [city]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pin) return;
    const marker = markerRef.current;
    if (!marker) {
      const created = new Marker({ color: '#b5285f', draggable: true }).setLngLat([pin.lng, pin.lat]).addTo(map);
      created.on('dragend', () => {
        const ll = created.getLngLat();
        onPinRef.current({ lat: ll.lat, lng: ll.lng });
      });
      markerRef.current = created;
      return;
    }
    const cur = marker.getLngLat();
    if (Math.abs(cur.lat - pin.lat) > 1e-7 || Math.abs(cur.lng - pin.lng) > 1e-7) marker.setLngLat([pin.lng, pin.lat]);
  }, [pin]);

  function locate() {
    if (!navigator.geolocation) {
      setGeoError("Couldn't get your location. Tap the map to drop a pin.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGeoError(undefined);
        onPinRef.current(next);
        mapRef.current?.flyTo({ center: [next.lng, next.lat], zoom: 16 });
      },
      () => setGeoError("Couldn't get your location. Tap the map to drop a pin."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  const far = pin != null && kmBetween(pin, city) > 40;

  return (
    <div className="space-y-2">
      <div className="border-ink/10 relative h-56 overflow-hidden border-2" style={{ touchAction: 'none' }}>
        <div ref={host} className="h-full w-full" />
      </div>
      <button type="button" onClick={locate} className="bg-seoul-3 h-11 w-full font-bold">
        Use my location
      </button>
      {geoError && <p className="text-muted text-sm">{geoError}</p>}
      {far && <p className="text-muted text-sm">This is far from {city.label}</p>}
      {!pin && !geoError && <p className="text-muted text-sm">Tap the map to drop a pin, or use your location.</p>}
    </div>
  );
}

export function AddSpotSheet({
  cityId,
  onClose,
  onCreated,
}: {
  cityId: CityId;
  onClose: () => void;
  onCreated: (spot: CustomSpot) => void;
}) {
  const city = CITY_BY_ID[cityId];
  const [name, setName] = useState('');
  const [nameKo, setNameKo] = useState('');
  const [blurb, setBlurb] = useState('');
  const [icon, setIcon] = useState<SpotIconId>('gate');
  const [pin, setPin] = useState<Pin | null>(null);
  const [saving, setSaving] = useState(false);
  const ready = name.trim().length > 0 && pin != null && !saving;

  async function save() {
    if (!ready || !pin) return;
    setSaving(true);
    const spot = await addCustomSpot({ cityId, name, nameKo, blurb, icon, lat: pin.lat, lng: pin.lng });
    onCreated(spot);
  }

  return (
    <Sheet title={`Add a place in ${city.label}`} subtitle="Shows up for everyone on the trip" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          aria-label="Name"
          maxLength={60}
          required
          className="bg-seoul-3 h-11 w-full px-3 text-base"
        />
        <input
          value={nameKo}
          onChange={(e) => setNameKo(e.target.value)}
          placeholder="Korean name (optional)"
          aria-label="Korean name"
          maxLength={60}
          className="bg-seoul-3 h-11 w-full px-3 text-base"
        />
        <textarea
          value={blurb}
          onChange={(e) => setBlurb(e.target.value)}
          placeholder="Short note (optional)"
          aria-label="Short note"
          rows={2}
          maxLength={200}
          className="bg-seoul-3 w-full resize-none px-3 py-2 text-base leading-snug"
        />
        <PinPicker city={city} pin={pin} onPin={setPin} />
        <div>
          <p className="mb-2 text-sm font-bold">Icon</p>
          <div className="grid grid-cols-4 gap-2">
            {SPOT_ICON_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setIcon(id)}
                aria-label={id}
                aria-pressed={icon === id}
                className={`bg-seoul-3 grid aspect-square place-items-center ${icon === id ? 'ring-ink ring-2' : ''}`}
              >
                <SpotGlyph icon={id} className="size-7" />
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={!ready} className="bg-accent h-12 w-full font-bold text-white disabled:opacity-40">
          Add
        </button>
      </form>
    </Sheet>
  );
}
