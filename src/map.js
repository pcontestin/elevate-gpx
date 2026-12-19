import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { state } from './state.js';
import { TYPE_LABELS } from './constants.js';
import { computeJunctions } from './junctions.js';

export function initMap() {
  if (state.map) return;
  state.map = L.map('map', { zoomControl: true });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    subdomains: 'abcd',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 20,
  }).addTo(state.map);
  state.map.setView([46.5, 2.5], 5);

  const ci = L.divIcon({ className: 'map-cursor-dot', iconSize: [14, 14], iconAnchor: [7, 7] });
  state.cursorMarker = L.marker([0, 0], { icon: ci, interactive: false, zIndexOffset: 2000 }).addTo(state.map);
  state.cursorMarker.setOpacity(0);
}

export function drawTrackOnMap(t) {
  const T = state.T;
  if (t.mapLayer) { t.mapLayer.remove(); t.markerLayer.remove(); }

  const latlngs = t.points.map(p => [p.lat, p.lon]);
  const weight = t.type === 'main' ? 3.5 : 2.5;
  t.mapLayer = L.polyline(latlngs, { color: t.color, weight, opacity: .92 }).addTo(state.map);

  t.markerLayer = L.layerGroup().addTo(state.map);

  // Start/end
  const s = t.points[0], e = t.points[t.points.length - 1];
  L.circleMarker([s.lat, s.lon], { radius: 6, fillColor: '#22cc66', color: '#fff', weight: 2, fillOpacity: 1 })
    .bindTooltip(T.departure, { direction: 'top' }).addTo(t.markerLayer);
  L.circleMarker([e.lat, e.lon], { radius: 6, fillColor: '#ff4060', color: '#fff', weight: 2, fillOpacity: 1 })
    .bindTooltip(T.arrival, { direction: 'top' }).addTo(t.markerLayer);

  // Roadbook markers
  const typeBadge = `<span class="popup-type ${t.type}">${TYPE_LABELS[t.type]}</span>`;
  t.roadbookPts.forEach(pt => {
    const ic = L.divIcon({ className: '', html: `<div style="font-size:17px;line-height:1;filter:drop-shadow(0 1px 3px #000a)">${pt.icon}</div>`, iconSize: [24, 24], iconAnchor: [12, 12] });
    L.marker([pt.lat, pt.lon], { icon: ic })
      .bindPopup(`${typeBadge}<div class="popup-name">${pt.icon} ${pt.name}</div>
        ${pt.sym ? `<div style="font-size:.7rem;color:#cc44ff">🏷 ${pt.sym}</div>` : ''}
        <div class="popup-row">Distance : <span>${pt.dist.toFixed(2)} km</span></div>
        <div class="popup-row">Altitude : <span>${Math.round(pt.ele)} m</span></div>
        ${pt.desc ? `<div class="popup-row" style="color:#aab;font-size:.74rem">${pt.desc}</div>` : ''}`)
      .addTo(t.markerLayer);
  });
}

export function setTrackVisibility(t, visible) {
  t.visible = visible;
  if (visible) { t.mapLayer && state.map.addLayer(t.mapLayer); t.markerLayer && state.map.addLayer(t.markerLayer); }
  else { t.mapLayer && state.map.removeLayer(t.mapLayer); t.markerLayer && state.map.removeLayer(t.markerLayer); }
  computeJunctions();
}

export function fitAllTracks() {
  const all = state.tracks.filter(t => t.mapLayer);
  if (!all.length) return;
  const group = L.featureGroup(all.map(t => t.mapLayer));
  state.map.fitBounds(group.getBounds(), { padding: [24, 24] });
}

// Header "Carte" toggle switch — shows/hides the map panel.
let mapVisible = false;
let setMapVisible = () => {};

export function initMapToggle() {
  const sw = document.getElementById('map-switch');
  const knob = document.getElementById('map-switch-knob');
  const wrap = document.getElementById('map-wrap');

  function setMap(on) {
    mapVisible = on;
    wrap.style.display = on ? 'block' : 'none';
    sw.style.background = on ? 'var(--accent)' : '#c8d0dc';
    knob.style.left = on ? '19px' : '3px';
    if (on && state.map) {
      setTimeout(() => {
        state.map.invalidateSize();
        const all = state.tracks.filter(t => t.mapLayer);
        if (all.length) {
          const group = L.featureGroup(all.map(t => t.mapLayer));
          state.map.fitBounds(group.getBounds(), { padding: [24, 24] });
        }
      }, 50);
    }
  }

  sw.style.cursor = 'pointer';
  sw.parentElement.addEventListener('click', () => setMap(!mapVisible));
  setMapVisible = setMap;
}

export function hideMap() {
  setMapVisible(false);
}

export function updateMapToggleVisibility() {
  document.getElementById('map-toggle-wrap').style.display = state.tracks.length ? 'flex' : 'none';
  if (!state.tracks.length) hideMap();
}
