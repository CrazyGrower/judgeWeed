// Fenêtres des moments d'effet, en minutes depuis la bouche (parcours.md §4).
// Module pur, importé par le serveur (tests) et par le navigateur.
const WINDOWS = {
  rise: { now: 12, late: 30 },
  peak: { now: 40, late: 75 },
  end: { now: 120, late: Infinity },
};

export function momentState(moment, minutes, { done = false, peakDone = false } = {}) {
  if (done) return 'done';
  const w = WINDOWS[moment];
  if (minutes < w.now) return 'later';
  if (minutes <= w.late) return 'now';
  // Une montée jamais notée devient « passée » une fois le pic enregistré.
  if (moment === 'rise' && peakDone) return 'skipped';
  return 'late';
}

export function elapsedMinutes(mouthAt, now) {
  if (!mouthAt) return null;
  return (now - new Date(mouthAt)) / 60000;
}
