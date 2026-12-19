import { state } from './state.js';
import { TYPE_COLORS, TYPE_LABELS } from './constants.js';
import { initMap, drawTrackOnMap, setTrackVisibility, fitAllTracks, updateMapToggleVisibility } from './map.js';
import { computeJunctions } from './junctions.js';
import { drawChart, exportChart } from './chart.js';

export function buildTrackItem(t) {
  const T = state.T;
  const div = document.createElement('div');
  div.className = 'track-item';
  div.dataset.id = t.id;
  div.draggable = true;

  const typeClass = { main: 'active-main', escape: 'active-escape', alt: 'active-alt' };

  div.innerHTML = `
    <div class="track-header">
      <span class="drag-handle" style="cursor:grab;color:#aab;font-size:1rem;flex-shrink:0;user-select:none;padding-right:4px" title="Drag to reorder">⠿</span>
      <div class="track-swatch" style="background:${t.color}"></div>
      <div class="track-label" title="${t.name}">${t.name}</div>
      <button class="track-toggle on" title="Afficher/masquer"></button>
    </div>
    <div class="track-body">
      <div class="type-row">
        <button class="type-btn ${t.type === 'main' ? typeClass.main : ''}" data-type="main">${T.principal}</button>
        <button class="type-btn ${t.type === 'escape' ? typeClass.escape : ''}" data-type="escape">${T.escape}</button>
        <button class="type-btn ${t.type === 'alt' ? typeClass.alt : ''}" data-type="alt">${T.alternative}</button>
      </div>
      <button class="delete-btn">${T.delete}</button>
    </div>`;

  // Toggle visibility
  div.querySelector('.track-toggle').addEventListener('click', e => {
    e.stopPropagation();
    const btn = e.currentTarget;
    const visible = btn.classList.contains('off');
    btn.classList.toggle('on', visible); btn.classList.toggle('off', !visible);
    div.classList.toggle('hidden-track', !visible);
    setTrackVisibility(t, visible);
    // Show/hide profile
    if (t.chartEl) t.chartEl.style.display = visible ? 'block' : 'none';
  });

  // Expand/collapse body on header click
  const body = div.querySelector('.track-body');
  body.style.display = 'block';
  div.querySelector('.track-header').addEventListener('click', () => {
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
  });

  // Type buttons
  div.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const newType = e.currentTarget.dataset.type;
      changeType(t, newType, div);
    });
  });

  // Delete
  div.querySelector('.delete-btn').addEventListener('click', () => removeTrack(t.id));

  return div;
}

export function changeType(t, newType, itemEl) {
  t.type = newType;
  t.color = TYPE_COLORS[newType];
  // Update swatch
  itemEl.querySelector('.track-swatch').style.background = t.color;
  // Update type buttons
  itemEl.querySelectorAll('.type-btn').forEach(b => {
    b.className = 'type-btn' + (b.dataset.type === newType ? ' active-' + newType : '');
  });
  // Redraw map
  drawTrackOnMap(t);
  if (!t.visible) { state.map.removeLayer(t.mapLayer); state.map.removeLayer(t.markerLayer); }
  // Update chart header
  if (t.chartEl) {
    t.chartEl.querySelector('.profile-swatch').style.background = t.color;
    const badge = t.chartEl.querySelector('.profile-type-badge');
    badge.className = 'profile-type-badge';
    badge.classList.add(newType === 'main' ? 'active-main' : newType === 'escape' ? 'active-escape' : 'active-alt');
    badge.style.background = t.color + '20'; badge.style.color = t.color;
    badge.textContent = TYPE_LABELS[newType];
    // Redraw chart color
    drawChart(t, t.chartEl);
  }
  computeJunctions();
}

export function removeTrack(id) {
  const t = state.tracks.find(t => t.id === id);
  if (!t) return;
  if (t.mapLayer) { t.mapLayer.remove(); t.markerLayer.remove(); }
  if (t.junctionLayer) t.junctionLayer.remove();
  if (t.chartEl) t.chartEl.remove();
  document.querySelector(`.track-item[data-id="${id}"]`)?.remove();
  state.tracks = state.tracks.filter(t => t.id !== id);
  computeJunctions();
  if (!state.tracks.length) document.getElementById('empty-state').style.display = 'flex';
  updateMapToggleVisibility();
}

export function addTrack(parsed, filename) {
  initMap();
  document.getElementById('empty-state').style.display = 'none';

  const id = ++state.idCounter;
  // Auto-type: first → main, rest → alt
  const existingMain = state.tracks.find(t => t.type === 'main');
  const type = existingMain ? 'alt' : 'main';
  const color = TYPE_COLORS[type];

  const t = {
    id, name: parsed.trackName, type, color, visible: true,
    points: parsed.points, roadbookPts: parsed.roadbookPts, stats: parsed,
    mapLayer: null, markerLayer: null, junctionLayer: null, chartEl: null,
  };
  state.tracks.push(t);
  updateMapToggleVisibility();

  // Map
  drawTrackOnMap(t);
  fitAllTracks();

  // Sidebar
  const item = buildTrackItem(t);
  document.getElementById('track-list').appendChild(item);

  // Profile section
  const T = state.T;
  const section = document.createElement('div');
  section.className = 'profile-section';
  section.draggable = true;
  section.innerHTML = `
    <div class="profile-head">
      <span class="drag-handle" style="cursor:grab;color:#aab;font-size:1rem;flex-shrink:0;user-select:none;padding-right:4px" title="Drag to reorder">⠿</span>
      <div class="profile-swatch" style="background:${color}"></div>
      <div class="profile-title">${parsed.trackName}</div>
      <div class="profile-meta">
        <div class="m"><b>${t.stats.totalDist.toFixed(1)}</b> km</div>
        <div class="m">↑<b>${Math.round(t.stats.ascent)}</b>m</div>
        <div class="m">↓<b>${Math.round(t.stats.descent)}</b>m</div>
        <div class="m"><b>${t.roadbookPts.length}</b> ${T.rbPoints}</div>
      </div>
      <span class="profile-type-badge active-${type}" style="background:${color}20;color:${color}">${TYPE_LABELS[type]}</span>
      <button class="export-btn">${T.exportPng}</button>
    </div>
    <div class="profile-body">
      <svg class="pchart"></svg>
      <div class="profile-tooltip"></div>
    </div>`;
  document.getElementById('profiles-wrap').appendChild(section);
  t.chartEl = section;

  section.querySelector('.export-btn').addEventListener('click', () => exportChart(t));

  // Draw chart — try immediately, then via ResizeObserver, then with delays
  const _body2 = section.querySelector('.profile-body');
  let _drawn2 = false;
  function tryDrawChart() {
    if (_drawn2) return;
    const w = _body2.getBoundingClientRect().width || _body2.offsetWidth || _body2.clientWidth;
    if (w > 50) {
      _drawn2 = true;
      _ro2.disconnect();
      drawChart(t, section);
      computeJunctions();
    }
  }
  const _ro2 = new ResizeObserver(tryDrawChart);
  _ro2.observe(_body2);
  // Multiple rAF + setTimeout fallbacks
  requestAnimationFrame(() => { tryDrawChart(); requestAnimationFrame(tryDrawChart); });
  setTimeout(tryDrawChart, 100);
  setTimeout(tryDrawChart, 400);
}
