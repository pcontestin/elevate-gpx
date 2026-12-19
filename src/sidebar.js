import { state } from './state.js';

const STORAGE_KEY = 'elevate.sidebarCollapsed';

function isCollapsed() {
  return document.querySelector('.app').classList.contains('sidebar-collapsed');
}

export function updateSidebarToggleLabel() {
  const btn = document.getElementById('sidebar-toggle');
  if (!btn || !state.T) return;
  const collapsed = isCollapsed();
  const label = collapsed ? state.T.expandSidebar : state.T.collapseSidebar;
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.setAttribute('aria-expanded', String(!collapsed));
}

function setCollapsed(collapsed) {
  document.querySelector('.app').classList.toggle('sidebar-collapsed', collapsed);
  updateSidebarToggleLabel();
  try { localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0'); } catch {}
}

export function initSidebar() {
  const app = document.querySelector('.app');
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
  // Apply the saved state without animating it on page load.
  app.classList.add('sidebar-no-anim');
  setCollapsed(saved === '1');
  requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove('sidebar-no-anim')));

  document.getElementById('sidebar-toggle').addEventListener('click', () => setCollapsed(!isCollapsed()));

  // Main column width changes: let charts and the map re-fit once the animation ends.
  app.addEventListener('transitionend', e => {
    if (e.target !== app || e.propertyName !== 'grid-template-columns') return;
    if (state.map) state.map.invalidateSize();
    window.dispatchEvent(new Event('resize'));
  });
}
