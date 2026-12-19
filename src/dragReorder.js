import { state } from './state.js';

function makeDraggable(container, itemSel, onReorder) {
  let src = null, fromHandle = false;

  // Closest matching selector, walking up from el
  function closest(el, sel) {
    while (el && el !== container) {
      if (el.matches && el.matches(sel)) return el;
      el = el.parentElement;
    }
    return null;
  }

  container.addEventListener('mousedown', e => {
    fromHandle = !!(e.target.closest ? e.target.closest('.drag-handle') : false);
  }, true);

  container.addEventListener('dragstart', e => {
    if (!fromHandle) { e.preventDefault(); return; }
    src = closest(e.target, itemSel);
    if (!src) { e.preventDefault(); return; }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    requestAnimationFrame(() => { if (src) src.classList.add('dragging'); });
  });

  container.addEventListener('dragover', e => {
    if (!src) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const over = closest(e.target, itemSel);
    container.querySelectorAll(itemSel).forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
    if (over && over !== src) {
      const r = over.getBoundingClientRect();
      over.classList.add(e.clientY < r.top + r.height / 2 ? 'drag-over-top' : 'drag-over-bottom');
    }
  });

  container.addEventListener('dragleave', e => {
    if (!e.relatedTarget || !container.contains(e.relatedTarget)) {
      container.querySelectorAll(itemSel).forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
    }
  });

  container.addEventListener('drop', e => {
    e.preventDefault();
    if (!src) return;
    const over = closest(e.target, itemSel);
    const savedSrc = src;
    cleanup();
    if (!over || over === savedSrc) return;
    const r = over.getBoundingClientRect();
    container.insertBefore(savedSrc, e.clientY < r.top + r.height / 2 ? over : over.nextSibling);
    onReorder();
  });

  container.addEventListener('dragend', cleanup);

  function cleanup() {
    if (src) src.classList.remove('dragging');
    src = null; fromHandle = false;
    container.querySelectorAll(itemSel).forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
  }
}

function syncFromSidebar() {
  const tl = document.getElementById('track-list');
  const pw = document.getElementById('profiles-wrap');
  const order = [...tl.querySelectorAll('.track-item')].map(el => state.tracks.find(t => t.id === +el.dataset.id)).filter(Boolean);
  state.tracks.length = 0; order.forEach(t => state.tracks.push(t));
  order.forEach(t => { if (t.chartEl) pw.appendChild(t.chartEl); });
}

function syncFromProfiles() {
  const tl = document.getElementById('track-list');
  const pw = document.getElementById('profiles-wrap');
  const order = [...pw.querySelectorAll('.profile-section')].map(el => state.tracks.find(t => t.chartEl === el)).filter(Boolean);
  state.tracks.length = 0; order.forEach(t => state.tracks.push(t));
  order.forEach(t => { const item = tl.querySelector(`.track-item[data-id="${t.id}"]`); if (item) tl.appendChild(item); });
}

export function initDragReorder() {
  setTimeout(() => {
    makeDraggable(document.getElementById('track-list'), '.track-item', syncFromSidebar);
    makeDraggable(document.getElementById('profiles-wrap'), '.profile-section', syncFromProfiles);
  }, 300);
}
