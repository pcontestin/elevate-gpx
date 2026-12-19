export function showTT(el, event, pt, wrap) {
  el.style.display = 'block';
  el.innerHTML = `<div class="tt-name">${pt.icon} ${pt.name}</div>
    ${pt.sym ? `<div style="font-size:.7rem;color:#cc44ff">🏷 ${pt.sym}</div>` : ''}
    <div class="tt-row">Dist : <span>${pt.dist.toFixed(2)} km</span></div>
    <div class="tt-row">Alt : <span>${Math.round(pt.ele)} m</span></div>
    ${pt.desc ? `<div style="color:#aab;font-size:.73rem;margin-top:3px">${pt.desc}</div>` : ''}`;
  posTT(event, el, wrap);
}

export function hideTT(el) {
  el.style.display = 'none';
}

export function posTT(event, el, wrap) {
  const r = wrap.getBoundingClientRect();
  let tx = event.clientX - r.left + 12, ty = event.clientY - r.top - 10;
  if (tx + 220 > wrap.clientWidth) tx -= 230;
  if (ty + 100 > wrap.clientHeight) ty -= 80;
  el.style.left = tx + 'px'; el.style.top = ty + 'px';
}
