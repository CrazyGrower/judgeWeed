# API de judgeWeed (serveur → front)

Toutes les réponses sont en JSON. Erreurs : `{ "error": "<code>", ... }` avec un statut 4xx/5xx.
`503 { error: 'isley_unreachable' }` = Isley injoignable (afficher, ne rien perdre).

## Catalogue

Le front importe les listes depuis `GET /api/catalog` (= `getCatalog()` de `src/catalog.js`) :
`aspect` (4 groupes), `defects`, `aromas` (5 familles), `effects` (3 familles), `methods`, `textures`,
`persistence`, `ash`, `onset`, `comedown`, `usage`, `regrow`, `sliders`.

## Routes

| Méthode | Chemin | Corps | Réponse |
|---|---|---|---|
| GET | `/api/home` | — | `{ active, recent[], hall_of_fame[]\|null, palate\|null }` |
| GET | `/api/harvests` | — | `[{ plant_id, name, strain, harvested_at, cure_days, photo_url }]` |
| POST | `/api/sessions` | `{ mode:'normal'\|'blind', plant_ids:[…], context:{…}, close_previous? }` | 201 `{ session, samples[], cartons? }` · 409 `{error:'active_session', session_id}` |
| GET | `/api/sessions/active` | — | 200 `{ session, samples[], cartons? }` · 204 |
| PATCH | `/api/sessions/:id` | champs de contexte, `blind_preference`, `closed:true` | la session |
| POST | `/api/sessions/:id/reveal` | `{ A: plant_id }` | la session (`revealed_at`) |
| GET | `/api/sessions/:id/confrontation` | — | `{ session, preference, revealed, samples:[{ letter, sample, answers, reference\|null }] }` |
| GET | `/api/samples/:id` | — | `{ sample, session, answers: { <étape>: {…} } }` |
| PUT | `/api/samples/:id/steps/:step` | champs partiels | `{ step, data }` (fusion clé par clé) |
| POST | `/api/samples/:id/steps/:step/skip` | — | `{ step, data:{…, skipped:true} }` |
| POST | `/api/samples/:id/photo` | octets bruts, `Content-Type: image/*` | l'échantillon (`photo_url`) |
| PUT | `/api/samples/:id/photo` | `{ keep: true }` | l'échantillon |
| POST | `/api/samples/:id/isley-retry` | — | l'échantillon (`isley_status`) |
| GET | `/isley-uploads/<chemin>` | — | l'image relayée depuis Isley |

`session` : `id, mode, created_at, mouth_at, closed_at, method, vape_temp, dose, days_off, company, rated_by,
blind_candidates, blind_order (['A','B','B','A']), blind_preference, revealed_at`.
`sample` : `id, session_id, letter, plant_id, plant_name, strain_name, harvested_at, photo_url, isley_report_id,
isley_status ('none'|'pending'|'sent'|'error'), isley_error`.
`cartons` (aveugle) : `[{ plant_id, name, initial }]` — l'initiale à écrire dans le carton.

## Contexte de session (`context` / PATCH)

`method` (id de `methods`), `vape_temp` (°C), `dose` (texte), `days_off` (entier), `company` (`'seul'|'accompagne'`),
`rated_by` (`'moi'` par défaut, sinon un prénom), `date` (ISO, à la création seulement).

## Réponses par étape (`PUT /api/samples/:id/steps/:step`)

| Étape | Champs |
|---|---|
| `aspect` | `items: [ids de aspect + defects]`, `frost: 1-5`, `photo: 'keep'\|'new'` |
| `nose_jar`, `nose_crumbled`, `raw_nose` | `families: [ids]`, `items: [ids]`, `intensity: 1-5`, `note: texte` |
| `mouth` | idem nez + `fidelity: 1-5`, `texture: [libellés]`, `persistence`, `ash`, `regular: bool` — **démarre le minuteur** (aussi par `skip`) |
| `rise`, `peak`, `end` | `tete_corps`, `energie_sedation`, `clarte_brouillard` (1 = gauche : tête / énergie / clarté ; 5 = droite), `puissance: 1-5`, `families`, `items` (ressentis) ; `rise.onset` ; `end.duration_h`, `end.comedown` |
| `verdict` | `rating: 1-5`, `usage: [libellés]`, `regrow`, `word`, `text` — avec `rating`, déclenche l'envoi à Isley |

**Fin de session** (mode normal) : elle se ferme (`closed_at`) dès que le verdict est validé (`validated: true`) **et** que
`end` porte une réponse, dans n'importe quel ordre ; sinon par `PATCH closed:true` (bouton « Terminer la session ») ou
au bout de 24 h. Une session fermée reste modifiable étape par étape.

Le smoke report est envoyé/mis à jour par le serveur ; le front n'affiche que `sample.isley_status`.
Fenêtres de temps : `public/lib/timeline.js` (`momentState`, `elapsedMinutes`). Sélecteur : `public/lib/picker.js`.
