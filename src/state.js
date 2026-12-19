// Shared mutable app state. Modules import `state` and mutate its properties
// (never reassign the export itself) so every module observes the same values.
export const state = {
  tracks: [],   // [{id,name,type,visible,points,roadbookPts,stats,color, mapLayer,markerLayer,junctionLayer, chartEl}]
  map: null,
  cursorMarker: null,
  idCounter: 0,
  lang: 'fr',
  T: null,      // current language dictionary, set by i18n.setLang()
};
