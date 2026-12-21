// Sélecteur en deux temps : on coche des familles, seules les cochées se
// déplient pour préciser. Une seule famille dépliée à la fois. État immuable.
export function emptyPicker(families) {
  return { families, checked: [], items: [], open: null };
}

const itemsOf = (s, familyId) => s.families.find((f) => f.id === familyId)?.items.map((i) => i.id) || [];

export function toggleFamily(s, familyId) {
  if (s.checked.includes(familyId)) {
    const drop = itemsOf(s, familyId);
    return { ...s, checked: s.checked.filter((f) => f !== familyId), items: s.items.filter((i) => !drop.includes(i)),
      open: s.open === familyId ? null : s.open };
  }
  return { ...s, checked: [...s.checked, familyId], open: familyId };
}

export function toggleItem(s, familyId, itemId) {
  const checked = s.checked.includes(familyId) ? s.checked : [...s.checked, familyId];
  const items = s.items.includes(itemId) ? s.items.filter((i) => i !== itemId) : [...s.items, itemId];
  return { ...s, checked, items, open: familyId };
}

// Ordre du catalogue, quel que soit l'ordre des touchers.
export function toAnswer(s) {
  const families = s.families.map((f) => f.id).filter((id) => s.checked.includes(id));
  const items = s.families.flatMap((f) => f.items.map((i) => i.id)).filter((id) => s.items.includes(id));
  return { families, items };
}

export function fromAnswer(families, answer = {}) {
  return { families, checked: [...(answer.families || [])], items: [...(answer.items || [])], open: null };
}

export function setOpen(s, familyId) {
  return { ...s, open: s.open === familyId ? null : familyId };
}
