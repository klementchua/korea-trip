import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Vite prebundles maplibre-gl.js without the sibling worker, so point at the real file.
setWorkerUrl(maplibreWorkerUrl);
