import L from 'leaflet';
import { state } from './state.js';
import { TYPE_COLORS, TYPE_LABELS, JUNCTION_RADIUS } from './constants.js';
import { haversineKm } from './geo.js';
import { posTT } from './tooltip.js';

// Junction detection — points on main that are close to escape/alt tracks.
export function computeJunctions() {
  const T = state.T;
  const main = state.tracks.find(t => t.type === 'main');
  if (!main) return;

  // Clear old junction layers on main
  if (main.junctionLayer) { main.junctionLayer.clearLayers(); }
  else { main.junctionLayer = L.layerGroup().addTo(state.map); }

  // For each non-main track, find closest points on main
  state.tracks.filter(t => t.type !== 'main' && t.visible).forEach(sec => {
    const color = TYPE_COLORS[sec.type];
    const jLayer = main.junctionLayer;

    // Build spatial index: for each point of secondary, find closest on main
    const seenMain = new Set();
    sec.points.forEach(sp => {
      let best = Infinity, bi = -1;
      main.points.forEach((mp, mi) => {
        const d = haversineKm(sp.lat, sp.lon, mp.lat, mp.lon);
        if (d < best) { best = d; bi = mi; }
      });
      if (best < JUNCTION_RADIUS && !seenMain.has(bi)) {
        seenMain.add(bi);
        const mp = main.points[bi];
        L.circleMarker([mp.lat, mp.lon], { radius: 5, fillColor: color, color: '#0c0f14', weight: 1.5, fillOpacity: 1 })
          .bindPopup(`<div class="popup-name">${T.junctionTooltip} ${TYPE_LABELS[sec.type]}</div>
            <div class="popup-row">${T.track} : <span>${sec.name}</span></div>
            <div class="popup-row">${T.altitude} : <span>${Math.round(mp.ele)} m</span></div>
            <div class="popup-row">${T.dist} : <span>${mp.dist.toFixed(2)} km</span></div>`)
          .addTo(jLayer);
      }
    });
  });

  // Mark junction points on main's chart
  redrawMainJunctionDots();
}

// Junction dots on main chart.
export function redrawMainJunctionDots() {
  const main = state.tracks.find(t => t.type === 'main');
  if (!main || !main._chartG) return;
  const jg = main._chartG.select('.junction-dots');
  jg.selectAll('*').remove();

  state.tracks.filter(t => t.type !== 'main' && t.visible).forEach(sec => {
    const color = TYPE_COLORS[sec.type];
    const seen = new Set();
    sec.points.forEach(sp => {
      let best = Infinity, bi = -1;
      main.points.forEach((mp, mi) => { const d = haversineKm(sp.lat, sp.lon, mp.lat, mp.lon); if (d < best) { best = d; bi = mi; } });
      if (best < JUNCTION_RADIUS && !seen.has(bi)) {
        seen.add(bi);
        const mp = main.points[bi];
        jg.append('circle')
          .attr('cx', main._xSc(mp.dist)).attr('cy', main._ySc(mp.ele))
          .attr('r', 5).attr('fill', color).attr('stroke', '#0c0f14').attr('stroke-width', 1.5)
          .style('cursor', 'pointer')
          .on('mouseover', ev => {
            const el = main.chartEl.querySelector('.profile-tooltip');
            el.style.display = 'block';
            el.innerHTML = `<div class="tt-name" style="color:${color}">Jonction ${TYPE_LABELS[sec.type]}</div>
              <div class="tt-row">Trace : <span>${sec.name}</span></div>
              <div class="tt-row">Dist : <span>${mp.dist.toFixed(2)} km</span></div>
              <div class="tt-row">Alt : <span>${Math.round(mp.ele)} m</span></div>`;
            posTT(ev, el, main.chartEl.querySelector('.profile-body'));
          })
          .on('mouseout', () => main.chartEl.querySelector('.profile-tooltip').style.display = 'none');
      }
    });
  });
}
