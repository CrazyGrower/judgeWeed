// Mise en forme des dates, durées et notes pour l'interface (pur, testé côté Node).
const pad = (n) => String(n).padStart(2, '0');

// Secondes → « 41:20 », ou « 1:05:09 » au-delà d'une heure.
export function mmss(seconds) {
  const t = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
  return (h ? `${h}:${pad(m)}` : pad(m)) + ':' + pad(s);
}

export function hhmm(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const WEEKDAY = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
// « lun. 28/12 »
export function dayShort(iso) {
  const d = new Date(iso);
  return `${WEEKDAY[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}
export const dayTime = (iso) => `${dayShort(iso)} · ${hhmm(iso)}`;

// Valeur d'un <input type="datetime-local"> pour une date locale.
export function localInput(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 4 → « 4,0 »
export const fmt1 = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

// 2.5 → « 2 h 30 »
export function hoursLabel(h) {
  if (h == null) return null;
  const min = Math.round(h * 60);
  return `${Math.floor(min / 60)} h` + (min % 60 ? ` ${pad(min % 60)}` : '');
}

// Jours d'affinage à une date donnée (null si la date de récolte manque).
export function cureDays(harvestedAt, atIso) {
  if (!harvestedAt) return null;
  return Math.floor((new Date(atIso) - new Date(harvestedAt)) / 86400000);
}
