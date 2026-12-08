import React, { useEffect, useRef, useState } from 'react';
import { createMap, pin } from './leafletMap.js';

const round6 = (n) => Math.round(n * 1e6) / 1e6;

// Pick a point by clicking the map, using the device location, or typing coordinates.
// value: { lat, lng } as strings (blank = not picked). onChange receives the same shape.
// readOnly shows the point without letting it move.
export default function MapPicker({ value, onChange, readOnly = false, height = 320 }) {
  const element = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const latestOnChange = useRef(onChange);
  latestOnChange.current = onChange;   // the map's click handler is set once; always call the latest
  const [tilesFailed, setTilesFailed] = useState(false);
  const [locating, setLocating] = useState(false);

  const lat = parseFloat(value.lat);
  const lng = parseFloat(value.lng);
  const hasPoint = !Number.isNaN(lat) && !Number.isNaN(lng);

  // Create the map once
  useEffect(() => {
    map.current = createMap(element.current, {
      center: hasPoint ? [lat, lng] : undefined,
      zoom: hasPoint ? 17 : undefined,
      onTileError: () => setTilesFailed(true),
    });
    if (!readOnly)
      map.current.on('click', (e) => latestOnChange.current({ lat: String(round6(e.latlng.lat)), lng: String(round6(e.latlng.lng)) }));
    return () => map.current.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the pin where the value says
  useEffect(() => {
    if (!map.current) return;
    if (!hasPoint) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) marker.current.setLatLng([lat, lng]);
    else marker.current = pin([lat, lng], '#dc2626').addTo(map.current);
  }, [lat, lng, hasPoint]);

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const next = { lat: String(round6(pos.coords.latitude)), lng: String(round6(pos.coords.longitude)) };
        onChange(next);
        map.current.setView([pos.coords.latitude, pos.coords.longitude], 17);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="map-picker panel-box" style={{padding: 0, overflow: 'hidden'}}>
      <div ref={element} className="map" style={{ height, borderRadius: 0, border: 'none' }} />
      {tilesFailed && (
        <p className="alert alert-error">
          The map could not load{readOnly ? '.' : '. Type the latitude and longitude instead.'}
        </p>
      )}
      {!readOnly && (
        <div className="map-inputs" style={{ padding: '0.75rem 1rem' }}>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <span className="field-label">Latitude</span>
            <input value={value.lat} inputMode="decimal" onChange={(e) => onChange({ ...value, lat: e.target.value })} />
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <span className="field-label">Longitude</span>
            <input value={value.lng} inputMode="decimal" onChange={(e) => onChange({ ...value, lng: e.target.value })} />
          </div>
          {navigator.geolocation && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={useMyLocation} disabled={locating}>
              {locating ? 'Finding you…' : 'Use my location'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
