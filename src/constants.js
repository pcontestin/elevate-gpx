export const TYPE_COLORS = { main: '#ff3355', escape: '#cc44ff', alt: '#008844' };
export const TYPE_LABELS = { main: 'Principal', escape: 'Escape', alt: 'Alternative' }; // updated by applyLang
export const JUNCTION_RADIUS = 0.08; // km — distance to consider a common point

const SYM_ICONS = {
  'turn-left':'↰','turn-right':'↱','turn-sharp-left':'⬅','turn-sharp-right':'➡',
  'turn-slight-left':'↖','turn-slight-right':'↗','u-turn':'↩','straight':'⬆',
  'roundabout':'🔄','fork-left':'↖','fork-right':'↗','waypoint':'📍','flag':'🚩',
  'home':'🏠','car':'🚗','bike':'🚴','hiker':'🚶','camping':'⛺','summit':'⛰',
  'peak':'🏔','water':'💧','food':'🍽','restaurant':'🍽','gas':'⛽','fuel':'⛽',
  'parking':'🅿','hotel':'🏨','danger':'⚠','warning':'⚠','caution':'⚠',
  'church':'⛪','castle':'🏰','monument':'🗿','viewpoint':'👁','photo':'📷',
  'start':'🟢','finish':'🏁','end':'🏁','arrival':'🏁','departure':'🟢',
  'info':'ℹ','bridge':'🌉','tunnel':'🚇','pass':'🏔','col':'🏔',
  'geocache':'🎯','bike trail':'🚴','hiking trail':'🥾','trail head':'🥾',
  'scenic area':'🌄','museum':'🏛','medical facility':'🏥',
  'gas station':'⛽','airport':'✈','train station':'🚉',
};

export function symToIcon(s) {
  if (!s) return '📍';
  const k = s.toLowerCase().trim();
  if (SYM_ICONS[k]) return SYM_ICONS[k];
  for (const [e, v] of Object.entries(SYM_ICONS)) if (k.includes(e) || e.includes(k)) return v;
  return '📍';
}
