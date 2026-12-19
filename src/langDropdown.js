import { state } from './state.js';
import { setLang, onLangApplied } from './i18n.js';

const FLAGS = {
  fr: 'https://flagcdn.com/w20/fr.png',
  ca: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPoAAACnCAMAAAAPIrEmAAAAIVBMVEX83QnaEhrrexL71grtgxH5zgruihD4xwvvkxD2vwz96FrmnCimAAAAsElEQVR4nO3YOREDQBDEwPX/8Afs9Bisq9SNYJTODAAAAAB/4Jo1lyzpRdKLpBdJL5JeJL1IepH0onL6LWv7GgQAAAA43bPK39z2gD3Si6QXSS+SXiS9SHqR9CLpRfPI2r4GAQAAAE7PrPI3tz1gj/Qi6UXSi6QXSS+SXiS9SHrRvLK2r0EAAACA0zur/M1tD9gjvUh6kfQi6UXSi6QXSS+SXjSfrO1rEAAAAOD0zfoBsWN7DbhlvD4AAAAASUVORK5CYII=',
  es: 'https://flagcdn.com/w20/es.png',
  en: 'https://flagcdn.com/w20/gb.png',
};
const NAMES = { fr: 'Français', ca: 'Català', es: 'Español', en: 'English' };

export function initLangDropdown() {
  const menu = document.getElementById('lang-menu');
  const flagEl = document.getElementById('lang-flag');
  const nameEl = document.getElementById('lang-name');

  function selectLang(l) {
    flagEl.src = FLAGS[l] || '';
    nameEl.textContent = NAMES[l] || l;
    menu.querySelectorAll('.lang-opt').forEach(o => o.classList.toggle('active', o.dataset.lang === l));
    menu.classList.remove('open');
    setLang(l);
  }

  // Keep the dropdown label in sync whenever the language changes elsewhere.
  onLangApplied(() => {
    nameEl.textContent = NAMES[state.lang] || state.lang;
    flagEl.src = FLAGS[state.lang] || '';
  });

  // Init with ca (default language)
  selectLang('ca');

  document.getElementById('lang-current').addEventListener('click', e => {
    e.stopPropagation();
    menu.classList.toggle('open');
  });
  menu.querySelectorAll('.lang-opt').forEach(opt => {
    opt.addEventListener('click', e => {
      e.stopPropagation();
      selectLang(opt.dataset.lang);
    });
  });
  document.addEventListener('click', () => menu.classList.remove('open'));
}
