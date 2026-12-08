import React, { useEffect, useRef, useState } from 'react';
import { listIssues } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { L, createMap, pin } from '../../components/leafletMap.js';
import useLoad from '../../hooks/useLoad.js';

const COLORS = { high: '#dc2626', medium: '#f59e0b', low: '#16a34a' };

// The popup is built from DOM nodes, not an HTML string, so issue text is never parsed as HTML
function popup(issue) {
  const box = document.createElement('div');
  const link = document.createElement('a');
  link.href = `#/issues/${value(issue, 'sys_id')}`;
  link.textContent = display(issue, 'number');
  const title = document.createElement('div');
  title.textContent = `${display(issue, 'category')} on ${display(issue, 'road_name') || 'unknown road'}`;
  const score = document.createElement('div');
  score.textContent = `Score ${display(issue, 'priority_score')} · ${display(issue, 'recommended_priority')} · ${display(issue, 'state')}`;
  box.append(link, title, score);
  return box;
}

// E2: open issues as pins coloured by recommended priority
export default function IssueMap() {
  const element = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  const { data, loading, error } = useLoad(() => listIssues('stateIN10,11,2'), []);

  useEffect(() => {
    map.current = createMap(element.current, { onTileError: () => setTilesFailed(true) });
    layer.current = L.layerGroup().addTo(map.current);
    return () => map.current.remove();
  }, []);

  useEffect(() => {
    if (!data) return;
    layer.current.clearLayers();
    const points = [];
    data.forEach((issue) => {
      const lat = parseFloat(value(issue, 'latitude'));
      const lng = parseFloat(value(issue, 'longitude'));
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;
      pin([lat, lng], COLORS[value(issue, 'recommended_priority')] || '#6b7280')
        .bindPopup(popup(issue))
        .addTo(layer.current);
      points.push([lat, lng]);
    });
    if (points.length) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
  }, [data]);

  return (
    <>
      <h1>Issue map</h1>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="alert alert-error">{error.message}</p>}
      {tilesFailed && <p className="alert alert-error">The map tiles could not load. Use the issue queue instead.</p>}
      <div className="panel-box" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="panel-title" style={{ padding: '0.75rem 1rem', margin: 0 }}>Issue map</div>
        <div ref={element} className="map" style={{ height: 560, borderRadius: 0, border: 'none' }} />
        <div className="map-legend">
          <div className="legend-items">
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.high }} /> High</span>
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.medium }} /> Medium</span>
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.low }} /> Low</span>
          </div>
          <span className="muted">open issues{data ? `: ${data.length}` : ''}</span>
        </div>
      </div>
    </>
  );
}
