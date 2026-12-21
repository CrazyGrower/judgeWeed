# judgeWeed — application (étapes 2 à 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une app web mobile qui guide une dégustation (normale ou à l'aveugle), enregistre chaque réponse au fil de l'eau et dépose un smoke report résumé dans Isley.

**Architecture:** Serveur Express + SQLite (better-sqlite3) qui sert un front vanilla en modules ES. Le serveur est le seul à parler à Isley (API v1, clé en variable d'environnement) : le téléphone ne voit jamais la clé. Les règles partagées (fenêtres de temps, sélecteur) vivent dans `public/lib/` en modules ES purs, testés côté Node et importés par le navigateur.

**Tech Stack:** Node 20 (ESM, `fetch` natif, `FormData`/`Blob`), Express 4, better-sqlite3 11, `node:test` + supertest. Pas de framework front, pas de build.

**Spec:** [`docs/superpowers/specs/2026-12-20-degustation-design.md`](../specs/2026-12-20-degustation-design.md) · listes : [`docs/socle/2026-12-20-socle-fonctionnel.md`](../../socle/2026-12-20-socle-fonctionnel.md) §5 · orchestration : [`mockups/parcours.md`](../../../mockups/parcours.md) §2-§8 · visuel : [`mockups/tour3-accueil.html`](../../../mockups/tour3-accueil.html) et `mockups/tour3-parcours.html`.

## Global Constraints

- Tout est facultatif **sauf la récolte et la date** ; aucune validation ne bloque une étape.
- Jamais plus de 25 choix visibles ; arômes et ressentis en deux temps (famille → précision ; une famille seule est valide).
- Pas d'authentification, pas de mode hors ligne ; accès LAN + tailnet via NPM.
- Isley : `ISLEY_URL` (ex. `http://isley:8080`), `ISLEY_KEY` (portée `write`), `PUBLIC_URL` (lien dans le report). Auth `Authorization: Bearer <key>`, base `/api/v1`, pages `limit` ≤ 200 + `next_cursor`.
- Un smoke report **par dégustation** ; jamais pour l'aveugle, ni si `rated_by` ≠ moi, ni sans note de verdict. Correction → `PATCH /smoke-reports/{id}` du même report.
- Correspondance critères (par nom, insensible à la casse et aux accents, préfixe) : `energie` ← `6 − tete_corps` ; `clarte` ← `6 − clarte_brouillard` ; `puissance` ← `puissance`. Curseurs app : 1 = tête / clarté, 5 = corps / brouillard. Valeurs du **pic**. Critère absent ou archivé : ignoré.
- Photo : description exacte `judgeWeed · tête` ; affichage = photo « tête » la plus récente, sinon dernière photo du plant, sinon `null` (dessin côté front).
- Fenêtres (minutes depuis la bouche) : montée plus tard < 12 ≤ maintenant ≤ 30 < en retard (jusqu'au pic noté, puis « passée ») ; pic < 40 ≤ maintenant ≤ 75 < en retard ; fin < 120 ≤ maintenant.
- Session : une seule active ; close d'elle-même 24 h après sa création ; le minuteur se calcule depuis `mouth_at` stocké.
- Isley en attente : nouvel essai toutes les 10 min (serveur) et à l'ouverture de l'accueil.
- Base SQLite unique `DB_PATH` (défaut `<repo>/data/judgeweed.db`), WAL — elle sera déclarée dans `backup-dumps` à l'étape NAS, hors de ce plan.
- Textes de l'interface en français ; corps ≥ 15 px, cibles ≥ 44 px ; palette et typo de la DA validée (variables CSS de `tour3-accueil.html`).

## Review Focus

- **Isley injoignable au verdict** : la dégustation est enregistrée, l'état passe `pending`, la fiche propose *Réessayer*, le passage suivant de la boucle l'envoie → test dans Task 6.
- **Verdict validé avant la fin, fin saisie le lendemain** : le même report est mis à jour (PATCH), jamais un second POST → test dans Task 6.
- **Récolte sans date de récolte** (`harvested_at` null) : sélectionnable, affinage `null`, aucun plantage → test dans Task 3.
- **Session oubliée plus de 24 h** : close automatiquement à la lecture, fiche lisible, un verdict noté reste envoyé → test dans Task 4.
- **Aveugle avec deux variétés de même initiale** (les deux Old School Mango Haze) : initiales de repli distinctes proposées → test dans Task 8.

---

## Structure des fichiers

```
package.json · server.js · Dockerfile · docker-compose.yml · .env.example · README.md
src/db.js            schéma + ouverture
src/catalog.js       listes du socle §5 (données) + getCatalog()
src/isley.js         client HTTP Isley (seul module qui parle à Isley)
src/fake-isley.js    faux Isley en mémoire (tests + ISLEY_FAKE=1 en local)
src/harvests.js      récoltes = plants récoltés + affinage + photo
src/sessions.js      sessions, échantillons, réponses (autosave)
src/report.js        construction du smoke report (pur)
src/isley-sync.js    envoi / mise à jour / boucle de reprise
src/home.js          accueil : récentes, hall of fame, palais (pur sur la base)
src/app.js           routes Express
public/index.html · public/style.css · public/manifest.webmanifest · public/icon-512.png
public/lib/timeline.js   fenêtres de temps (pur, partagé)
public/lib/picker.js     état du sélecteur deux temps (pur, partagé)
public/lib/api.js        fetch + bandeau « pas enregistré » + rejeu
public/app.js            routeur #ecran + montage des écrans
public/screens/*.js      un fichier par écran
test/*.test.js
```

---

### Task 1: Socle du projet, schéma et catalogue

**Files:**
- Create: `package.json`, `server.js`, `src/db.js`, `src/catalog.js`, `.env.example`
- Test: `test/db.test.js`, `test/catalog.test.js`

**Interfaces:**
- Produces: `openDb(path?: string): Database` ; `getCatalog(): { aspect: Group[], aromas: Family[], effects: Family[], textures: string[], ... }` avec `Family = { id, label, items: {id,label}[] }`.

Schéma (`src/db.js`, `CREATE TABLE IF NOT EXISTS`) :
- `sessions(id INTEGER PK, mode TEXT CHECK(mode IN ('normal','blind')), created_at TEXT, mouth_at TEXT NULL, closed_at TEXT NULL, method TEXT, vape_temp INTEGER, dose TEXT, days_off INTEGER, company TEXT, rated_by TEXT NOT NULL DEFAULT 'moi', blind_candidates TEXT NULL /* JSON [plant_id,plant_id] */, blind_order TEXT NULL /* JSON ["A","B","B","A"] */, blind_preference TEXT NULL, revealed_at TEXT NULL)`
- `samples(id INTEGER PK, session_id INTEGER REFERENCES sessions, letter TEXT NULL, plant_id INTEGER NULL, plant_name TEXT, strain_name TEXT, harvested_at TEXT NULL, photo_url TEXT NULL, isley_report_id INTEGER NULL, isley_status TEXT NOT NULL DEFAULT 'none' CHECK(isley_status IN ('none','pending','sent','error')), isley_error TEXT NULL, isley_synced_at TEXT NULL)`
- `answers(sample_id INTEGER REFERENCES samples, step TEXT, data TEXT NOT NULL /* JSON */, updated_at TEXT, PRIMARY KEY(sample_id, step))` — `step ∈ aspect, nose_jar, nose_crumbled, mouth, rise, peak, end, verdict, raw_nose`.

- [ ] **Step 1: Tests qui échouent** — `openDb(':memory:')` crée les 3 tables (via `sqlite_master`) ; `getCatalog().aromas` a 5 familles (`fruite, sucre, vegetal, epice_terre, funk`) totalisant **25** précisions ; `aspect` totalise **20** cases + défauts (`graines, moisissure, herbe_coupee`) ; `effects` a 3 familles (`tete, corps, negatifs`) totalisant **23** ressentis ; chaque `id` est unique dans sa liste. Libellés copiés mot pour mot du socle §5 (ex. `{ id:'tropical', label:'Tropical (mangue, ananas)' }`).
- [ ] **Step 2:** `npm test` → FAIL (modules absents).
- [ ] **Step 3:** `package.json` (`"type":"module"`, scripts `start`, `test: node --test`, deps `express@^4.19`, `better-sqlite3@^11`, dev `supertest@^7`), `src/db.js`, `src/catalog.js` (listes en données), `server.js` calqué sur PixelStash (crée `data/`, port `PORT||3000`).
- [ ] **Step 4:** `npm install && npm test` → PASS.
- [ ] **Step 5:** Commit `feat: socle serveur, schéma et catalogue du socle`.

### Task 2: Client Isley et faux Isley

**Files:**
- Create: `src/isley.js`, `src/fake-isley.js`
- Test: `test/isley.test.js`

**Interfaces:**
- Produces: `createIsley({ baseUrl, key, fetch = globalThis.fetch })` →
  `listHarvestedPlants(): Promise<Plant[]>` (suit `next_cursor`, `phase=harvested`, `limit=200`) ·
  `listImages(plantId): Promise<Image[]>` · `listCriteria(): Promise<Criterion[]>` ·
  `createReport(plantId, body, idempotencyKey): Promise<SmokeReport>` · `updateReport(id, body): Promise<SmokeReport>` ·
  `uploadImage(plantId, bytes: Buffer, mime: string, description: string): Promise<Image>`.
  Erreurs : `class IsleyError extends Error { status: number|0, code: string }` (`status 0, code 'unreachable'` sur erreur réseau ou délai > 8 s).
- `createFakeIsley(state?)` → `{ fetch, state }` : un `fetch` compatible qui sert `/api/v1/plants`, `/plants/{id}/images`, `/smoke-criteria`, `POST /plants/{id}/smoke-reports`, `PATCH /smoke-reports/{id}`, `POST /plants/{id}/images`, avec `state.down = true` pour simuler une panne. Données par défaut : MWHS #1 (Curing), Livers Big Brussels (Curing), Old School Mango Haze #1 et #2 (Success), Purple Punch #1 sans `harvested_at` ; les 8 critères réels (`Arôme … Combustion`, dont `Énergie (haut) ↔ corps (bas)` id 6, `Clarté (haut) ↔ brouillard (bas)` id 7, `Puissance` id 4).

- [ ] **Step 1: Tests** — en-tête `Authorization: Bearer k` envoyé ; deux pages (`next_cursor`) fusionnées ; `state.down` → `IsleyError` `code:'unreachable'` ; réponse 409 `{error:{code:'plant_not_harvested'}}` → `IsleyError` `status 409, code 'plant_not_harvested'` ; `uploadImage` envoie un `multipart/form-data` avec `image` et `description`.
- [ ] **Step 2:** FAIL. **Step 3:** implémenter (`AbortSignal.timeout(8000)`). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: client Isley et faux Isley de test`.

### Task 3: Récoltes

**Files:**
- Create: `src/harvests.js`, `src/app.js` (`createApp({ db, isley, now = () => new Date() })`, avec `GET /api/health` → `{ok:true}`) ; Modify: `server.js` (`ISLEY_FAKE=1` branche `createFakeIsley()`, `ISLEY_FAKE_DOWN=1` le met en panne ; sans `ISLEY_URL` ni faux → refus de démarrer avec un message clair)
- Test: `test/harvests.test.js`

**Interfaces:**
- Consumes: `createIsley` (Task 2).
- Produces: `pickPhoto(images): string|null` ; `toHarvest(plant, images, now): { plant_id, name, strain, harvested_at, cure_days, photo_url }` ; `createHarvestService(isley, now)` avec `list(): Promise<Harvest[]>` (cache 5 min) ; route `GET /api/harvests` → 200 liste triée par `harvested_at` décroissant, `null` en dernier ; Isley injoignable → **503** `{ error: 'isley_unreachable' }`.

- [ ] **Step 1: Tests** — `cure_days` = jours entiers entre `harvested_at` et `now` ; `harvested_at: null` → `cure_days: null` et présent dans la liste ; `pickPhoto` préfère la plus récente dont `description === 'judgeWeed · tête'`, sinon `images[0]`, sinon `null` ; `photo_url` préfixée par `/isley-uploads/…` (le serveur relaie `/uploads` d'Isley, voir Task 7) ; 503 quand `state.down`.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS.
- [ ] **Step 5:** Commit `feat: liste des récoltes lue dans Isley`.

### Task 4: Sessions, échantillons, réponses

**Files:**
- Create: `src/sessions.js` ; Modify: `src/app.js`
- Test: `test/sessions.test.js`

**Interfaces:**
- Produces (module) : `createSession(db, { mode, plants: Harvest[], context }, now)` · `getActiveSession(db, now)` (clôt d'abord toute session > 24 h) · `saveStep(db, sampleId, step, partial, now)` (fusion JSON clé par clé, dernière écriture gagne ; `step==='mouth'` fixe `sessions.mouth_at` s'il est vide) · `getSample(db, id)` → échantillon + `answers` par étape + session.
- Routes : `POST /api/sessions` (409 `{error:'active_session', session_id}` si une session est active, sauf `close_previous:true`) · `GET /api/sessions/active` (204 sinon) · `PATCH /api/sessions/:id` (contexte, `closed:true`) · `PUT /api/samples/:id/steps/:step` (400 si étape inconnue) · `POST /api/samples/:id/steps/:step/skip` (pour la bouche : fixe `mouth_at`) · `GET /api/samples/:id`.

- [ ] **Step 1: Tests** — deux `PUT` successifs sur `nose_jar` (`{families:['fruite']}` puis `{intensity:3}`) → `{families:['fruite'], intensity:3}` ; `mouth_at` fixé au premier enregistrement ou *skip* de `mouth`, jamais réécrit ; une session créée il y a 25 h est close par `GET /api/sessions/active` (204) et son échantillon reste lisible ; seconde création → 409 ; avec `close_previous` → 201 et l'ancienne close ; `rated_by` par défaut `'moi'`.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS.
- [ ] **Step 5:** Commit `feat: sessions et enregistrement au fil de l'eau`.

### Task 5: Fenêtres de temps (partagé)

**Files:**
- Create: `public/lib/timeline.js`
- Test: `test/timeline.test.js`

**Interfaces:**
- Produces: `momentState(moment: 'rise'|'peak'|'end', minutes: number, { done: boolean, peakDone: boolean }): 'later'|'now'|'late'|'done'|'skipped'` ; `elapsedMinutes(mouthAt: string, now: Date): number|null`.

- [ ] **Step 1: Tests** (tableau) — `rise`: 11→later, 12→now, 30→now, 31→late, 31 avec `peakDone`→skipped ; `peak`: 39→later, 40→now, 75→now, 76→late ; `end`: 119→later, 120→now, 2000→now ; `done:true`→done partout ; `mouthAt` null → `null`.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS. **Step 5:** Commit `feat: fenêtres de temps des moments d'effet`.

### Task 6: Smoke report et synchronisation Isley

**Files:**
- Create: `src/report.js`, `src/isley-sync.js` ; Modify: `src/app.js`, `server.js` (boucle 10 min)
- Test: `test/report.test.js`, `test/isley-sync.test.js`

**Interfaces:**
- Consumes: `getSample` (Task 4), `createIsley` (Task 2).
- Produces: `topAromas(answers, n=3): string[]` (compte les précisions de `nose_jar`, `nose_crumbled`, `mouth` ; une famille sans précision compte sous son libellé de famille ; égalité → ordre du catalogue) · `buildReport(sample, criteria, publicUrl): body|null` (`null` si mode aveugle, `rated_by≠'moi'`, ou pas de `verdict.rating`) · `syncSample(db, isley, sampleId, publicUrl): Promise<'sent'|'pending'|'error'|'none'>` · `retryPending(db, isley, publicUrl)` ; routes `POST /api/samples/:id/isley-retry`. `saveStep` sur `verdict`, `peak`, `end`, `nose_*`, `mouth` d'un échantillon `sent`, ou sur `verdict` avec note, déclenche `syncSample` sans bloquer la réponse.

`body` = `{ report_date: <date du jour de la session, AAAA-MM-JJ>, consumption_method: <method>, rating, description: "<mot> — Arômes : a, b, c — Fiche : <PUBLIC_URL>/#fiche/<id>", scores: [...] }` (scores selon Global Constraints ; omis si pas de pic).

- [ ] **Step 1: Tests** — pic `{tete_corps:2, clarte_brouillard:1, puissance:4}` → scores `[{6,4},{7,5},{4,4}]` ; aveugle / `rated_by:'Léo'` / sans note → `null` et statut `none` ; premier envoi → `createReport` avec `Idempotency-Key: judgeweed-sample-<id>` puis `isley_report_id` stocké, statut `sent` ; modification de `end` après envoi → **un seul** `createReport` et un `updateReport` ; `state.down` au verdict → statut `pending`, la réponse du `PUT` reste 200 ; `retryPending` après rétablissement → `sent` ; 409 `plant_not_harvested` → `error` avec le message.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS. **Step 5:** Commit `feat: smoke report envoyé et tenu à jour dans Isley`.

### Task 7: Photos

**Files:**
- Modify: `src/app.js`
- Test: `test/photo.test.js`

**Interfaces:**
- Produces: `POST /api/samples/:id/photo` (corps brut `image/jpeg|png|webp|heic`, `express.raw` limite 20 Mo) → `uploadImage(plant_id, bytes, mime, 'judgeWeed · tête')` puis `samples.photo_url` ; `PUT /api/samples/:id/photo { keep: true }` garde la photo de la récolte ; `GET /isley-uploads/*` relaie `ISLEY_URL/uploads/*` (le téléphone n'a pas besoin d'atteindre Isley).

- [ ] **Step 1: Tests** — l'envoi crée une image côté faux Isley avec la bonne description et met à jour `photo_url` ; échantillon sans `plant_id` (aveugle non révélé) → 409 ; Isley en panne → 503, réponses de l'étape intactes.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS. **Step 5:** Commit `feat: photo de la tête envoyée dans Isley`.

### Task 8: Aveugle

**Files:**
- Modify: `src/sessions.js`, `src/app.js`
- Test: `test/blind.test.js`

**Interfaces:**
- Produces: `blindInitials(nameA, nameB): [string, string]` (première lettre ; si égales, première lettre suivie du premier chiffre ou du mot qui diffère, ex. `OS1`/`OS2`) ; création `mode:'blind'` avec 2 récoltes → session `blind_candidates`, `blind_order:['A','B','B','A']`, deux échantillons `letter A|B`, `plant_id NULL` ; `PATCH` `blind_preference ∈ A|B|egalite` ; `POST /api/sessions/:id/reveal { A: plant_id }` → B = l'autre candidat, remplit `plant_id/plant_name/strain_name/photo_url`, `revealed_at` ; `GET /api/sessions/:id/confrontation` → pour chaque lettre : réponses aveugles + dernière dégustation normale de la même récolte (aspect compris) ou `null`.

- [ ] **Step 1: Tests** — `blindInitials('MWHS #1','Livers Big Brussels')` → `['M','L']` ; `('Old School Mango Haze #1','Old School Mango Haze #2')` → deux valeurs distinctes ; révéler avec un plant hors candidats → 400 ; aucune synchro Isley en aveugle même avec un verdict ; la confrontation renvoie la dégustation normale existante de MWHS.
- [ ] **Steps 2-4:** FAIL → implémenter → PASS. **Step 5:** Commit `feat: session à l'aveugle, révélation et confrontation`.

### Task 9: Données de l'accueil

**Files:**
- Create: `src/home.js` ; Modify: `src/app.js`
- Test: `test/home.test.js`

**Interfaces:**
- Produces: `GET /api/home` → `{ active: {session, sample, mouth_at}|null, recent: Card[3], hall_of_fame: Card[]|null, palate: {aromas:{label,count}[3], body_mean:number|null, label:string}|null }`. `Card = { sample_id, name, photo_url, rating, word, aromas[3], date, isley_status }`. Uniquement dégustations normales `rated_by='moi'`. Hall of fame : meilleure note par récolte, top 3, `null` sous 2 récoltes notées. Palais : `null` sous 3 dégustations notées ; `body_mean` = moyenne `tete_corps` des pics des dégustations notées ≥ 4 ; `label` : < 2,5 « Plutôt tête », > 3,5 « Plutôt corps », sinon « Entre les deux ». Appeler `GET /api/home` déclenche `retryPending` sans l'attendre.

- [ ] **Step 1: Tests** — l'avis de « Léo » n'entre ni dans `recent` ni dans les classements ; 1 récolte notée → `hall_of_fame: null` ; 3 dégustations dont 2 à 4+ avec pics 1 et 2 → `body_mean 1.5`, « Plutôt tête ».
- [ ] **Steps 2-4:** FAIL → implémenter → PASS. **Step 5:** Commit `feat: accueil — récentes, hall of fame, palais`.

### Task 10: Front — coquille, accueil et parcours normal

**Files:**
- Create: `public/index.html`, `public/style.css`, `public/manifest.webmanifest`, `public/icon-512.png`, `public/lib/api.js`, `public/lib/picker.js`, `public/app.js`, `public/screens/{home,context,aspect,nose,mouth,session,effect,verdict,fiche}.js`
- Test: `test/picker.test.js`

**Interfaces:**
- Consumes: toutes les routes ci-dessus, `public/lib/timeline.js`.
- Produces: `picker.js` : `togglefamily(state, familyId)`, `toggleItem(state, familyId, itemId)`, `toAnswer(state) → { families: string[], items: string[] }` (cocher une précision coche sa famille ; décocher une famille retire ses précisions ; une seule famille dépliée à la fois). `api.js` : `save(sampleId, step, partial)` — envoi immédiat, en cas d'échec réseau bandeau « Pas enregistré — reconnecte-toi » et rejeu automatique au retour (`online`), dernière valeur par clé gagnante.

Visuel : porter les écrans de `mockups/tour3-parcours.html` (déclinaison validée) et l'accueil de `mockups/tour3-accueil.html`, sans les pastilles numérotées ni le panneau de démo. Ouvrir sur *Session en cours* si `GET /api/sessions/active` répond. Minuteur visible dans l'en-tête de chaque étape, calculé depuis `mouth_at`. Rappels : bulle à +15 et +45 (une fois chacun), `Notification` + `navigator.vibrate` si permis, jamais requis. Bouton *Passer* sur chaque étape.

- [ ] **Step 1: Tests `picker`** (les 3 règles ci-dessus).
- [ ] **Steps 2-4:** FAIL → implémenter le front → PASS.
- [ ] **Step 5: Vérification réelle** — `ISLEY_FAKE=1 npm start`, puis Chrome sans affichage en 390 × 844 : parcourir accueil → contexte (MWHS #1) → aspect → nez → bouche → session en cours → pic → verdict → fiche ; capture de chaque écran relue ; la fiche affiche « Envoyé à Isley » ; `ISLEY_FAKE_DOWN=1` → « en attente » + *Réessayer*. Aucune erreur console.
- [ ] **Step 6:** Commit `feat: interface — accueil et parcours normal`.

### Task 11: Front — aveugle

**Files:**
- Create: `public/screens/blind-{pick,cartons,shuffle,pass,preference,reveal,compare}.js` ; Modify: `public/app.js`

Écrans A1-A7 de `parcours.md` §6 : choix des 2 récoltes, guidage « écris *M* au milieu du carton, au crayon » avec les initiales de `blindInitials`, mélange yeux fermés, lettres A/B, passages A-B-B-A (nez à cru + bouche ; le 2ᵉ passage rouvre la même fiche), préférence, révéler (« A était… » parmi les 2 noms), confrontation côte à côte.

- [ ] **Step 1: Vérification réelle** (Chrome sans affichage, 390 px, faux Isley) : un aveugle complet de bout en bout, captures relues, aucune erreur console, aucun envoi Isley dans l'état du faux.
- [ ] **Step 2:** Commit `feat: interface — parcours à l'aveugle`.

### Task 12: Empaquetage et lancement local

**Files:**
- Create: `Dockerfile`, `docker-compose.yml`, `.dockerignore` ; Modify: `README.md`

Dockerfile calqué sur PixelStash (node:20-bookworm-slim, utilisateur `node`, `HEALTHCHECK` sur `/api/health`, `DB_PATH=/app/data/judgeweed.db`). README : lancement local, variables, tests.

- [ ] **Step 1:** `docker build -t judgeweed .` puis `docker run -e ISLEY_FAKE=1 -p 3000:3000 judgeweed` → `/api/health` 200 et accueil servi.
- [ ] **Step 2:** `npm test` → tout PASS.
- [ ] **Step 3:** Commit `chore: image Docker et documentation`.

**Fin du plan : arrêt 2.** Le déploiement (clé API Isley, NPM, `backup-dumps` `SQLITES=`, exclusion kopia, fiches du NAS) se fait avec le feu vert de Matthis, par le skill `deployer-nas`.
