// Avancement des passages à l'aveugle (A-B-B-A). Chaque passage terminé est
// noté dans l'étape `raw_nose` de l'échantillon concerné, sous la clé
// `passage_<n>_at` : l'ordre et l'heure de chaque passage restent sur le serveur.
export const passKey = (index) => `passage_${index + 1}_at`;

// order : ['A','B','B','A'] ; samples : [{ letter, answers }]
export function blindProgress(order, samples) {
  const byLetter = Object.fromEntries(samples.map((s) => [s.letter, s.answers || {}]));
  const done = order.map((letter, i) => Boolean(byLetter[letter]?.raw_nose?.[passKey(i)]));
  const first = done.indexOf(false);
  return { done, pass: first < 0 ? order.length : first };
}
