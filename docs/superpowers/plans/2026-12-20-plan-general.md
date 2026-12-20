# Plan — App de dégustation branchée sur Isley

Référence : [`docs/socle/2026-12-20-socle-fonctionnel.md`](../../socle/2026-12-20-socle-fonctionnel.md) (§7 et §8 mis à jour le 20/12).

## Étape 0 — Conception écrite (avant tout code)
- Figer le socle en document de conception : approche D, aveugle « nom dans le carton », envoi vers Isley, ordre de livraison.
- Choix techniques (mon appel, à corriger) : même pile que PixelStash — Node + Express + SQLite (better-sqlite3), front léger sans framework, installable sur l'écran d'accueil (PWA), en HTTPS via NPM, accès LAN + tailnet.
- Nouveau dépôt `judgeWeed/` (renommé depuis `degustation/`) dans `projet perso/`.

## Étape 1 — Passage d'un agent UX / DA
- Un agent dédié dessine l'enchaînement des écrans : accueil → nouvelle session → étapes 0 à 5 → rappels → verdict ; parcours aveugle ; fiche.
- Il propose 2-3 directions artistiques (ambiance cave à vin, carnet de dégustation, pixel art façon PixelStash…) en maquettes cliquables.
- Contraintes qu'on lui donne : téléphone d'une main, 2-3 min max par moment, saisie famille → précision, ≤ 25 choix visibles, tout facultatif.
- Tu choisis la DA et valides le parcours avant le code.

## Étape 2 — Socle technique (pour le 28/12)
- Base : sessions, échantillons, moments, réponses ; listes d'arômes, d'aspect et d'effets en données initiales.
- Lecture des récoltes par l'API v1 d'Isley (clé `read`) : plant, variété, date de récolte → durée d'affinage.
- Sauvegarde au fil de l'eau : chaque réponse est enregistrée dès qu'elle est saisie.

## Étape 3 — Parcours normal (pour le 28/12)
- Contexte, aspect, nez (bocal puis effrité), bouche, effet montée / pic / fin, verdict.
- Rappels à +15 et +45 min (minuteur à l'écran, notification si possible) ; reprise d'une étape en retard ou le lendemain.
- Fiche d'une dégustation lisible d'un coup d'œil.
- Envoi du smoke report vers Isley à la validation du verdict (clé `write`), mis à jour si correction.

## Étape 4 — Parcours aveugle (pour le 30/12)
- Guidage « nom dans le carton », suivi A-B-B-A, nez à cru + bouche, préférence, révéler, deux fiches côte à côte.

## Étape 5 — Mise en service sur le NAS
- Déploiement par le skill `deployer-nas`, hôte NPM LAN + tailnet.
- Règle 3 : base SQLite déclarée dans `SQLITES=` de `backup-dumps` + fichiers vifs exclus de kopia ; vérification de l'instantané.
- Règle 1 : fiche `43-perso.md`, `30-reseau.md`, compteurs, annexes régénérées.

## Étape 6 — Après les fêtes
- Profil d'une récolte, comparaison côte à côte, synthèse variété, vue croisée et filtre par dégustateur.

Filet : si une étape manque le jour J, papier avec les mêmes listes, ressaisie ensuite.

## Exécution — d'un seul tenant, avec deux arrêts
- Les dates (28/12, 30/12) sont celles de tes sessions, pas des estimations de durée : le travail de code tient en quelques heures d'agent, pas en jours.
- Arrêt 1 : après l'étape 1, tu choisis la DA et valides le parcours (seule décision qui t'appartient vraiment).
- Les étapes 2 à 4 s'enchaînent ensuite sans toi, testées en local.
- Arrêt 2 : avant l'étape 5, ton feu vert pour toucher au NAS (déploiement, `backup-dumps`, kopia) et une clé API Isley à créer dans ses réglages.
- L'étape 6 attend d'avoir plusieurs dégustations : elle se fera dans une autre session.
