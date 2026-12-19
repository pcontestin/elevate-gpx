import * as d3 from 'd3';
import { state } from './state.js';
import { showTT, hideTT, posTT } from './tooltip.js';
import { redrawMainJunctionDots } from './junctions.js';

export function wrapText(txt, max) {
  if (!txt) return [];
  const words = txt.split(/\s+/), lines = []; let cur = '';
  for (const w of words) {
    if ((cur + (cur ? ' ' : '') + w).length <= max) { cur += (cur ? ' ' : '') + w; }
    else { if (cur) lines.push(cur); if (w.length > max) { let r = w; while (r.length > max) { lines.push(r.slice(0, max)); r = r.slice(max); } cur = r; } else cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawChart(t, container) {
  const T = state.T;
  const points = t.points;
  const roadbookPts = t.roadbookPts;
  const eleMin = t.stats.eleMin;
  const eleMax = t.stats.eleMax;
  const totalDist = t.stats.totalDist;
  const wrap = container.querySelector('.profile-body');
  const svgEl = container.querySelector('svg.pchart');
  const tooltipEl = container.querySelector('.profile-tooltip');

  const W = Math.max(wrap.getBoundingClientRect().width || wrap.offsetWidth || 600, 200) - 8;

  // ── Label constants ────────────────────────────────────────────
  const CHAR_W = 6.0;
  const FONT_SZ = 10;
  const LINE_H = 12;
  const PAD_X = 6;
  const PAD_Y = 4;
  const MAX_C = 13;
  const MARGIN = { left: 52, right: 16, bottom: 34 };
  const iW = W - MARGIN.left - MARGIN.right;

  // ── Pre-compute pill sizes ─────────────────────────────────────
  const xScTmp = d3.scaleLinear().domain([0, totalDist]).range([0, iW]);
  const pillInfos = roadbookPts.map(pt => {
    // Strip trailing altitude pattern e.g. "Col du Lautaret 2058m" → "Col du Lautaret"
    const cleanName = (pt.name || '').replace(/\s*[\d\s.,]+\s*m\s*$/i, '').trim();
    const lines = wrapText(cleanName, MAX_C);
    const nL = Math.min(lines.length, 3);
    const pillW = Math.max(...lines.slice(0, nL).map(l => l.length)) * CHAR_W + PAD_X * 2;
    const pillH = nL * LINE_H + LINE_H + PAD_Y * 2; // +1 row for altitude
    const cx = xScTmp(pt.dist);
    const pillX = Math.min(Math.max(cx - pillW / 2, 0), iW - pillW);
    return { pt, cleanName, lines, nL, pillW, pillH, cx, pillX };
  });

  // ── Placement: closest to curve first, push UP on collision ────
  const placed = [];
  function noCollide(x1, y1, x2, y2) {
    return !placed.some(p => x1 < p.x2 + 2 && x2 > p.x1 - 2 && y1 < p.y2 + 2 && y2 > p.y1 - 2);
  }

  // Sort by x so we process left→right (deterministic)
  [...pillInfos].sort((a, b) => a.cx - b.cx).forEach(inf => {
    const bx1 = inf.pillX, bx2 = inf.pillX + inf.pillW;
    let bestY = 0;
    for (let step = 0; step < 60; step++) {
      const tryY = step * (inf.pillH + 3);
      if (noCollide(bx1, tryY, bx2, tryY + inf.pillH)) { bestY = tryY; break; }
      if (step === 59) bestY = tryY;
    }
    inf.labelY = bestY;
    placed.push({ x1: bx1, y1: bestY, x2: bx2, y2: bestY + inf.pillH });
  });

  // ── Compute heights ────────────────────────────────────────────
  const LABEL_ZONE_H = placed.length ? Math.max(...placed.map(p => p.y2)) + 10 : 4;
  const CURVE_H = Math.min(160, Math.max(110, W * 0.18));
  const margin_top = LABEL_ZONE_H + 6;
  const H = margin_top + CURVE_H + MARGIN.bottom;
  const iH = CURVE_H;

  // ── Build SVG ──────────────────────────────────────────────────
  const svg = d3.select(svgEl).attr('width', W).attr('height', H);
  svg.selectAll('*').remove();

  const uid = 'g' + t.id;
  const defs = svg.append('defs');
  const grad = defs.append('linearGradient').attr('id', 'ag' + uid)
    .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  grad.append('stop').attr('offset', '0%').attr('stop-color', t.color).attr('stop-opacity', .45);
  grad.append('stop').attr('offset', '100%').attr('stop-color', t.color).attr('stop-opacity', .03);
  defs.append('clipPath').attr('id', 'cp' + uid)
    .append('rect').attr('width', iW).attr('height', iH);

  // Separator line between label zone and curve zone
  svg.append('line')
    .attr('x1', MARGIN.left).attr('y1', margin_top)
    .attr('x2', W - MARGIN.right).attr('y2', margin_top)
    .attr('stroke', '#1e2a3a').attr('stroke-width', 1);

  // ── Curve group (origin = curve top-left) ─────────────────────
  const g = svg.append('g').attr('transform', `translate(${MARGIN.left},${margin_top})`);

  const xSc = d3.scaleLinear().domain([0, totalDist]).range([0, iW]);
  const pad = (eleMax - eleMin) * .10 || 10;
  const ySc = d3.scaleLinear().domain([eleMin - pad, eleMax + pad]).range([iH, 0]);

  t._xSc = xSc; t._ySc = ySc; t._chartG = g; t._iH = iH; t._uid = uid;

  // Grid
  g.append('g').call(d3.axisLeft(ySc).ticks(4).tickSize(-iW).tickFormat(''))
    .selectAll('line,path').style('stroke', '#e0e6f0').style('stroke-dasharray', '3 3');
  g.append('g').attr('transform', `translate(0,${iH})`)
    .call(d3.axisBottom(xSc).ticks(5).tickSize(-iH).tickFormat(''))
    .selectAll('line,path').style('stroke', '#e0e6f0').style('stroke-dasharray', '3 3');

  // Y axis — altitude values always shown
  const yAx = g.append('g').call(
    d3.axisLeft(ySc).ticks(5).tickFormat(d => Math.round(d) + 'm')
  );
  yAx.selectAll('text').style('fill', '#7a8a9a').style('font-size', '10px');
  yAx.selectAll('.domain,.tick line').style('stroke', '#c8d4e0');

  // X axis
  const xAx = g.append('g').attr('transform', `translate(0,${iH})`).call(
    d3.axisBottom(xSc).ticks(5).tickFormat(d => d.toFixed(1) + 'km')
  );
  xAx.selectAll('text').style('fill', '#7a8a9a').style('font-size', '10px');
  xAx.selectAll('.domain,.tick line').style('stroke', '#c8d4e0');

  // Area fill + curve line
  const area = d3.area().x(d => xSc(d.dist)).y0(iH).y1(d => ySc(d.ele)).curve(d3.curveCatmullRom.alpha(.5));
  const lineFn = d3.line().x(d => xSc(d.dist)).y(d => ySc(d.ele)).curve(d3.curveCatmullRom.alpha(.5));
  g.append('path').datum(points).attr('d', area).attr('fill', `url(#ag${uid})`).attr('clip-path', `url(#cp${uid})`);
  g.append('path').datum(points).attr('d', lineFn).attr('fill', 'none').attr('stroke', t.color).attr('stroke-width', 2).attr('clip-path', `url(#cp${uid})`);

  // ── Label group (absolute SVG coords from top) ─────────────────
  const gLbl = svg.append('g').attr('transform', `translate(${MARGIN.left},0)`);

  // Floating edit input (shared, appended to profile-body)
  function openLabelEditor(pt, anchorX, anchorY, wrapEl, redrawFn) {
    // Remove any existing editor
    wrapEl.querySelectorAll('.rb-editor').forEach(el => el.remove());

    const wrapRect = wrapEl.getBoundingClientRect();

    const inp = document.createElement('input');
    inp.className = 'rb-editor';
    inp.type = 'text';
    inp.value = (pt._editName !== undefined ? pt._editName : (pt.name || '').replace(/\s*[\d\s.,]+\s*m\s*$/i, '').trim());
    inp.style.cssText = `
      position:absolute;
      left:${anchorX - wrapRect.left - 60}px;
      top:${anchorY - wrapRect.top - 14}px;
      width:120px;
      padding:3px 7px;
      font-size:10px;
      font-weight:700;
      border:1px solid var(--accent);
      border-radius:5px;
      background:#fff;
      color:#1a2030;
      box-shadow:0 2px 10px #1a6adf22;
      outline:none;
      z-index:100;
    `;
    wrapEl.appendChild(inp);
    inp.focus();
    inp.select();

    function confirm() {
      const newName = inp.value.trim();
      if (newName) pt._editName = newName;
      inp.remove();
      redrawFn();
    }
    function cancel() { inp.remove(); }

    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); confirm(); }
      if (e.key === 'Escape') { e.preventDefault(); cancel(); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', confirm);
    inp.addEventListener('click', e => e.stopPropagation());
  }

  // ── Draw roadbook markers and labels ──────────────────────────
  if (roadbookPts.length > 0) {
    pillInfos.forEach(inf => {
      const { pt, nL, pillW, pillH, pillX, labelY } = inf;
      // Use edited name if available
      const displayName = pt._editName !== undefined ? pt._editName : inf.cleanName;
      const displayLines = wrapText(displayName, MAX_C).slice(0, nL);
      const dotX = xSc(pt.dist);
      const dotY = ySc(pt.ele);
      const flippedY = LABEL_ZONE_H - labelY - pillH;

      // Dashed tick column in curve zone
      g.append('line')
        .attr('x1', dotX).attr('y1', 0).attr('x2', dotX).attr('y2', iH)
        .attr('stroke', t.color + '18').attr('stroke-width', 1).attr('stroke-dasharray', '3 3');

      // Connector from pill bottom to separator
      gLbl.append('line')
        .attr('x1', dotX).attr('y1', flippedY + pillH + 2)
        .attr('x2', dotX).attr('y2', LABEL_ZONE_H + 6)
        .attr('stroke', t.color + '44').attr('stroke-width', 1).attr('stroke-dasharray', '3 2');

      // Dot on curve — colour by track type
      g.append('circle').attr('cx', dotX).attr('cy', dotY).attr('r', 5)
        .attr('fill', t.color).attr('stroke', '#ffffff').attr('stroke-width', 1.5)
        .style('cursor', 'pointer')
        .on('mouseover', ev => showTT(tooltipEl, ev, pt, wrap))
        .on('mouseout', () => hideTT(tooltipEl));

      // Name lines
      const altLabel = Math.round(pt.ele) + ' m';
      const nameGroup = gLbl.append('g').style('cursor', 'text');

      // Invisible hover background (full pill area, triggers edit state)
      const hoverBg = nameGroup.append('rect')
        .attr('x', pillX).attr('y', flippedY)
        .attr('width', pillW).attr('height', pillH)
        .attr('rx', 4)
        .attr('fill', 'transparent')
        .style('cursor', 'text');

      // Edit pencil — hidden by default, shown on hover
      const editIcon = nameGroup.append('text')
        .attr('x', pillX + pillW - 2)
        .attr('y', flippedY + 11)
        .attr('text-anchor', 'end')
        .style('font-size', '9px')
        .style('fill', '#1a6adf')
        .style('opacity', '0')
        .style('pointer-events', 'none')
        .style('transition', 'opacity .15s')
        .text('✎');

      // Name text rows
      displayLines.forEach((ln, li) => {
        nameGroup.append('text')
          .attr('x', pillX + pillW / 2)
          .attr('y', flippedY + PAD_Y + LINE_H * (li + 1))
          .attr('text-anchor', 'middle')
          .style('font-size', `${FONT_SZ}px`).style('fill', '#1a2030')
          .style('font-weight', '700').style('pointer-events', 'none')
          .text(ln);
      });

      // Altitude
      nameGroup.append('text')
        .attr('x', pillX + pillW / 2)
        .attr('y', flippedY + PAD_Y + LINE_H * nL + LINE_H)
        .attr('text-anchor', 'middle')
        .style('font-size', `${FONT_SZ - 1}px`).style('fill', '#8a96a8')
        .style('font-weight', '400').style('pointer-events', 'none')
        .text(altLabel);

      // Hover: show edit icon
      nameGroup.on('mouseover', function () {
        editIcon.style('opacity', '0.55');
        hoverBg.attr('fill', '#1a6adf08');
      });
      nameGroup.on('mouseout', function () {
        editIcon.style('opacity', '0');
        hoverBg.attr('fill', 'transparent');
      });

      // Click: open inline editor
      nameGroup.on('click', function (event) {
        event.stopPropagation();
        hideTT(tooltipEl);
        // Compute anchor in page coords
        const svgRect2 = svgEl.getBoundingClientRect();
        const scaleX = svgRect2.width / W;
        // Label centre in SVG coords = MARGIN.left + pillX + pillW/2, y = flippedY + pillH/2
        const svgLabelX = (MARGIN.left + pillX + pillW / 2) * scaleX + svgRect2.left;
        const svgLabelY = ((flippedY + pillH / 2) * (svgRect2.height / H)) + svgRect2.top;
        openLabelEditor(pt, svgLabelX, svgLabelY, wrap, () => {
          drawChart(t, container);
          redrawMainJunctionDots();
        });
      });
    });
  }

  // Junction dots layer (drawn on top, managed separately)
  g.append('g').attr('class', 'junction-dots');

  // Cursor
  const cLine = g.append('line').attr('y1', 0).attr('y2', iH).attr('stroke', '#ffffff22').attr('stroke-width', 1).style('display', 'none').style('pointer-events', 'none');
  const cDot = g.append('circle').attr('r', 4).attr('fill', t.color).attr('stroke', '#0c0f14').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');

  g.append('rect').attr('width', iW).attr('height', iH).attr('fill', 'transparent')
    .on('mousemove', function (event) {
      const [mx] = d3.pointer(event);
      const dist = xSc.invert(mx);
      const idx = d3.bisectLeft(points.map(p => p.dist), dist);
      const pt = points[Math.min(idx, points.length - 1)];
      cLine.attr('x1', mx).attr('x2', mx).style('display', null);
      cDot.attr('cx', xSc(pt.dist)).attr('cy', ySc(pt.ele)).style('display', null);
      // tooltip
      const tt = tooltipEl;
      tt.style.display = 'block';
      tt.innerHTML = `<div class="tt-row">${T.dist} : <span>${pt.dist.toFixed(2)} km</span></div>
        <div class="tt-row">${T.altitude} : <span>${Math.round(pt.ele)} m</span></div>
        ${pt.name ? `<div class="tt-name">${pt.icon} ${pt.name}</div>` : ''}`;
      posTT(event, tt, wrap);
      // map cursor
      if (state.cursorMarker) { state.cursorMarker.setLatLng([pt.lat, pt.lon]); state.cursorMarker.setOpacity(1); }
    })
    .on('mouseleave', () => {
      cLine.style('display', 'none'); cDot.style('display', 'none'); hideTT(tooltipEl);
      if (state.cursorMarker) state.cursorMarker.setOpacity(0);
    });
}

export function exportChart(t) {
  const svgEl = t.chartEl.querySelector('svg.pchart');
  const str = new XMLSerializer().serializeToString(svgEl);
  const canvas = document.createElement('canvas'), sc = 2;
  canvas.width = +svgEl.getAttribute('width') * sc;
  canvas.height = +svgEl.getAttribute('height') * sc;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const img = new Image(), blob = new Blob([str], { type: 'image/svg+xml' }), url = URL.createObjectURL(blob);
  img.onload = () => {
    ctx.scale(sc, sc); ctx.drawImage(img, 0, 0); URL.revokeObjectURL(url);
    const a = document.createElement('a'); a.download = t.name + '_profil.png'; a.href = canvas.toDataURL('image/png'); a.click();
  };
  img.src = url;
}
