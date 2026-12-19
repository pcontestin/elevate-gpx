import { state } from './state.js';
import { TYPE_LABELS } from './constants.js';
import { drawChart } from './chart.js';
import { redrawMainJunctionDots } from './junctions.js';
import { updateSidebarToggleLabel } from './sidebar.js';

export const LANGS = {
  fr: {
    title:"Roadbook Multi-GPX", badge:"Génération de profils d’élévation", mapLabel:"Carte",
    itineraires:"Itinéraires", collapseSidebar:"Réduire le panneau", expandSidebar:"Déplier le panneau", addGpx:"Ajouter des GPX", dropText:"Glissez un ou plusieurs fichiers",
    principal:"Principal", escape:"Escape", alternative:"Alternative",
    delete:"Supprimer", distance:"Distance", ascent:"Dénivelé +", descent:"Dénivelé −",
    rbPoints:"pts roadbook", exportPng:"⬇ PNG",
    departure:"Départ", arrival:"Arrivée", junction:"Jonction",
    track:"Trace", altitude:"Alt.", dist:"Dist.",
    secType_escape:"escape", secType_alt:"alternatif",
    position:"Position", troncon:"Tronçon", deltaKm:"Δ km",
    importMsg:"Importez des fichiers GPX pour afficher la carte et les profils",
    errorIn:"Erreur dans",
    legendMain:"Principal", legendEscape:"Escape", legendAlt:"Alternative",
    legendJuncEscape:"Jonction escape", legendJuncAlt:"Jonction alternative",
    junctionTooltip:"Jonction", posLabel:"Position",
  },
  ca: {
    title:"Roadbook Multi-GPX", badge:"Generació de perfils d’elevació", mapLabel:"Mapa",
    itineraires:"Itineraris", collapseSidebar:"Replegar el panell", expandSidebar:"Desplegar el panell", addGpx:"Afegir GPX", dropText:"Arrossegueu un o diversos fitxers",
    principal:"Principal", escape:"Escapada", alternative:"Alternativa",
    delete:"Eliminar", distance:"Distància", ascent:"Desnivell +", descent:"Desnivell −",
    rbPoints:"pts roadbook", exportPng:"⬇ PNG",
    departure:"Sortida", arrival:"Arribada", junction:"Cruïlla",
    track:"Traçat", altitude:"Alt.", dist:"Dist.",
    secType_escape:"escapada", secType_alt:"alternatiu",
    position:"Posició", troncon:"Tram", deltaKm:"Δ km",
    importMsg:"Importeu fitxers GPX per mostrar el mapa i els perfils",
    errorIn:"Error a",
    legendMain:"Principal", legendEscape:"Escapada", legendAlt:"Alternativa",
    legendJuncEscape:"Cruïlla escapada", legendJuncAlt:"Cruïlla alternativa",
    junctionTooltip:"Cruïlla", posLabel:"Posició",
  },
  es: {
    title:"Roadbook Multi-GPX", badge:"Generación de perfiles de altitud", mapLabel:"Mapa",
    itineraires:"Itinerarios", collapseSidebar:"Contraer el panel", expandSidebar:"Expandir el panel", addGpx:"Añadir GPX", dropText:"Arrastre uno o varios archivos",
    principal:"Principal", escape:"Escape", alternative:"Alternativa",
    delete:"Eliminar", distance:"Distancia", ascent:"Desnivel +", descent:"Desnivel −",
    rbPoints:"pts roadbook", exportPng:"⬇ PNG",
    departure:"Salida", arrival:"Llegada", junction:"Enlace",
    track:"Traza", altitude:"Alt.", dist:"Dist.",
    secType_escape:"escape", secType_alt:"alternativo",
    position:"Posición", troncon:"Tramo", deltaKm:"Δ km",
    importMsg:"Importa archivos GPX para mostrar el mapa y los perfiles",
    errorIn:"Error en",
    legendMain:"Principal", legendEscape:"Escape", legendAlt:"Alternativa",
    legendJuncEscape:"Enlace escape", legendJuncAlt:"Enlace alternativa",
    junctionTooltip:"Enlace", posLabel:"Posición",
  },
  en: {
    title:"Roadbook Multi-GPX", badge:"Elevation profile generator", mapLabel:"Map",
    itineraires:"Routes", collapseSidebar:"Collapse sidebar", expandSidebar:"Expand sidebar", addGpx:"Add GPX", dropText:"Drop one or more files",
    principal:"Main", escape:"Escape", alternative:"Alternative",
    delete:"Delete", distance:"Distance", ascent:"Ascent", descent:"Descent",
    rbPoints:"roadbook pts", exportPng:"⬇ PNG",
    departure:"Start", arrival:"Finish", junction:"Junction",
    track:"Track", altitude:"Alt.", dist:"Dist.",
    secType_escape:"escape", secType_alt:"alternative",
    position:"Position", troncon:"Segment", deltaKm:"Δ km",
    importMsg:"Import GPX files to display the map and profiles",
    errorIn:"Error in",
    legendMain:"Main", legendEscape:"Escape", legendAlt:"Alternative",
    legendJuncEscape:"Escape junction", legendJuncAlt:"Alternative junction",
    junctionTooltip:"Junction", posLabel:"Position",
  },
};

state.lang = 'ca';
state.T = LANGS[state.lang];

// Modules that need to react to a language change (dropdown UI, empty-state
// animation, …) register a callback here instead of monkey-patching applyLang.
const langChangeListeners = [];
export function onLangApplied(fn) {
  langChangeListeners.push(fn);
}

export function setLang(l) {
  state.lang = l;
  state.T = LANGS[l];
  applyLang();
}

export function applyLang() {
  const T = state.T;
  document.documentElement.lang = state.lang;
  document.title = 'Elevate';
  document.querySelector('header h1').textContent = 'Elevate';
  document.querySelector('header .badge').textContent = T.badge;
  const mapLbl = document.getElementById('map-toggle-label');
  if (mapLbl) mapLbl.textContent = T.mapLabel || 'Carte';
  document.querySelector('.sidebar-title').textContent = T.itineraires;
  document.querySelector('#drop-zone p').innerHTML = T.dropText + ' <strong>.gpx</strong>';
  document.querySelector('#file-btn .file-btn-label').textContent = T.addGpx;
  document.getElementById('file-btn').title = T.addGpx;
  updateSidebarToggleLabel();
  const es = document.getElementById('empty-state-text');
  if (es) es.textContent = T.importMsg;
  const addBtn = document.getElementById('empty-add-btn');
  if (addBtn) addBtn.textContent = '＋ ' + T.addGpx;
  // Legend
  const legRows = document.querySelectorAll('.map-legend .leg-row');
  if (legRows.length >= 5) {
    legRows[0].childNodes[1].textContent = ' ' + T.legendMain;
    legRows[1].childNodes[1].textContent = ' ' + T.legendEscape;
    legRows[2].childNodes[1].textContent = ' ' + T.legendAlt;
    legRows[3].childNodes[1].textContent = ' ' + T.legendJuncEscape;
    legRows[4].childNodes[1].textContent = ' ' + T.legendJuncAlt;
  }
  // Type buttons on all track items
  document.querySelectorAll('.type-btn[data-type="main"]').forEach(b => b.textContent = T.principal);
  document.querySelectorAll('.type-btn[data-type="escape"]').forEach(b => b.textContent = T.escape);
  document.querySelectorAll('.type-btn[data-type="alt"]').forEach(b => b.textContent = T.alternative);
  document.querySelectorAll('.delete-btn').forEach(b => b.textContent = T.delete);
  document.querySelectorAll('.export-btn').forEach(b => b.textContent = T.exportPng);
  // TYPE_LABELS used for badges and popups
  TYPE_LABELS.main = T.principal;
  TYPE_LABELS.escape = T.escape;
  TYPE_LABELS.alt = T.alternative;
  // Redraw all charts to pick up new labels
  state.tracks.forEach(t => { if (t.chartEl && t.visible) drawChart(t, t.chartEl); });
  if (state.tracks.length) setTimeout(redrawMainJunctionDots, 50);

  langChangeListeners.forEach(fn => fn());
}
