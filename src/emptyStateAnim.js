import { state } from './state.js';
import { onLangApplied } from './i18n.js';

export function initEmptyStateAnim() {
  const clipRect = document.getElementById('clip-rect');
  const dots = [...document.querySelectorAll('.rb-pt')];
  const msgEl = document.getElementById('empty-state-text');
  let startTime = null;
  const DURATION = 2200; // ms to draw the line
  const DOT_DELAYS = [0.35, 0.58, 0.82]; // fraction of DURATION when each dot appears

  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function step(ts) {
    if (!startTime) startTime = ts;
    const raw = Math.min((ts - startTime) / DURATION, 1);
    const t = easeInOut(raw);

    // Expand clip rect to reveal line + area
    if (clipRect) clipRect.setAttribute('width', Math.round(t * 600));

    // Dots fade in at their delay threshold
    dots.forEach((dot, i) => {
      const threshold = DOT_DELAYS[i];
      const dotT = Math.max(0, Math.min(1, (raw - threshold) / 0.12));
      dot.style.opacity = dotT.toFixed(3);
    });

    if (raw < 1) { requestAnimationFrame(step); }
    else {
      // Loop after a pause
      setTimeout(() => {
        // Only replay if still in empty state
        if (document.getElementById('empty-state').style.display !== 'none') {
          startTime = null;
          dots.forEach(d => d.style.opacity = '0');
          if (clipRect) clipRect.setAttribute('width', '0');
          setTimeout(() => { requestAnimationFrame(step); }, 400);
        }
      }, 2800);
    }
  }

  function updateMsg() {
    if (msgEl) msgEl.textContent = state.T.importMsg || '';
  }
  onLangApplied(updateMsg);
  updateMsg();

  requestAnimationFrame(step);
}
