import './style.css';
import { state } from './state.js';
import { drawChart } from './chart.js';
import { redrawMainJunctionDots } from './junctions.js';
import { initMapToggle } from './map.js';
import { initUpload } from './upload.js';
import { initDragReorder } from './dragReorder.js';
import { initEmptyStateAnim } from './emptyStateAnim.js';
import { initLangDropdown } from './langDropdown.js';
import { initSidebar } from './sidebar.js';

initMapToggle();
initUpload();
initDragReorder();
initEmptyStateAnim();
initSidebar();
initLangDropdown(); // also applies the default language once, via selectLang('fr')

window.addEventListener('resize', () => {
  state.tracks.forEach(t => { if (t.chartEl && t.visible) drawChart(t, t.chartEl); });
  setTimeout(redrawMainJunctionDots, 100);
});
