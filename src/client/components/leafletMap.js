// Shared Leaflet setup for the report map and the issue map.
// Pins are circle markers, so no marker image files need to be bundled.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Cebu City, where the demo data lives
export const DEFAULT_CENTER = [10.3157, 123.8854];
export const DEFAULT_ZOOM = 14;

/**
 * Create a map in `element` with OpenStreetMap tiles.
 * onTileError is called once if tiles fail to load (for example when the instance blocks the tile host).
 */
export function createMap(element, { center = DEFAULT_CENTER, zoom = DEFAULT_ZOOM, onTileError } = {}) {
  const map = L.map(element).setView(center, zoom);
  let reported = false;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
    // ServiceNow serves the page with Referrer-Policy: same-origin, so tiles would go out with no
    // Referer and OpenStreetMap blocks them. Send the instance's origin, as its tile policy requires.
    referrerPolicy: 'strict-origin-when-cross-origin',
  })
    .on('tileerror', () => {
      if (!reported && onTileError) onTileError();
      reported = true;
    })
    .addTo(map);
  return map;
}

export function pin(latLng, color = '#1e3a5f') {
  return L.circleMarker(latLng, { radius: 9, color: '#ffffff', weight: 2, fillColor: color, fillOpacity: 0.95 });
}

export { L };
