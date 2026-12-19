import * as d3 from 'd3';
import { symToIcon } from './constants.js';
import { haversineKm } from './geo.js';

export function parseGPX(text, filename) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const trackName = doc.querySelector('trk > name')?.textContent?.trim() || filename.replace(/\.gpx$/i, '');
  const trkpts = [...doc.querySelectorAll('trkpt')];
  if (!trkpts.length) throw new Error('Aucun trkpt trouvé');

  let cum = 0;
  const points = trkpts.map((pt, i) => {
    const lat = parseFloat(pt.getAttribute('lat')), lon = parseFloat(pt.getAttribute('lon'));
    const ele = parseFloat(pt.querySelector('ele')?.textContent || 0);
    if (i > 0) { const p = trkpts[i - 1]; cum += haversineKm(parseFloat(p.getAttribute('lat')), parseFloat(p.getAttribute('lon')), lat, lon); }
    const name = pt.querySelector('name')?.textContent?.trim() || pt.querySelector('cmt')?.textContent?.trim() || '';
    const sym = pt.querySelector('sym')?.textContent?.trim() || '';
    const desc = pt.querySelector('desc')?.textContent?.trim() || '';
    return { lat, lon, ele, dist: cum, name, sym, desc, isRB: !!(name || sym), icon: symToIcon(sym) };
  });

  // Waypoints → nearest track point
  [...doc.querySelectorAll('wpt')].forEach(wpt => {
    const lat = parseFloat(wpt.getAttribute('lat')), lon = parseFloat(wpt.getAttribute('lon'));
    const name = wpt.querySelector('name')?.textContent?.trim() || '';
    const sym = wpt.querySelector('sym')?.textContent?.trim() || '';
    const desc = wpt.querySelector('desc')?.textContent?.trim() || '';
    if (!name) return;
    let minD = Infinity, ni = 0;
    points.forEach((p, i) => { const d = haversineKm(lat, lon, p.lat, p.lon); if (d < minD) { minD = d; ni = i; } });
    if (minD < 0.5 && !points[ni].name) { points[ni].name = name; points[ni].sym = sym; points[ni].desc = desc; points[ni].icon = symToIcon(sym); points[ni].isRB = true; }
  });

  const roadbookPts = points.filter(p => p.isRB && p.name);
  let asc = 0, desc2 = 0;
  for (let i = 1; i < points.length; i++) { const d = points[i].ele - points[i - 1].ele; if (d > 0) asc += d; else desc2 += Math.abs(d); }
  return {
    trackName, points, roadbookPts,
    ascent: asc, descent: desc2,
    eleMin: d3.min(points, p => p.ele), eleMax: d3.max(points, p => p.ele),
    totalDist: points[points.length - 1].dist,
  };
}
