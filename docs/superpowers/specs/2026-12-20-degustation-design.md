# Dégustation guidée — conception

*20/12/2026 · approuvée par Matthis (plan validé) · source fonctionnelle :
[`docs/socle/2026-12-20-socle-fonctionnel.md`](../../socle/2026-12-20-socle-fonctionnel.md) (§1-§6 = critères et listes, §7-§8 = décisions).
Ce document ne recopie pas les listes : il fixe le cadre et les décisions.*

## Intention

Déguster une récolte comme un vin : un parcours guidé sur téléphone pendant la session, des listes fermées
d'arômes et d'effets, des moments imposés. But : savoir quel type d'effet Matthis préfère, quelle récolte
recultiver, et s'il distingue deux variétés à l'aveugle. Un seul dégustateur (Matthis), avec un champ
« noté par » pour consigner l'avis d'un autre.

## Objectifs · non-objectifs · anti-objectifs

- **Objectifs** : parcours guidé pas à pas ; listes fermées (socle §5) ; rattachement à une récolte Isley
  (durée d'affinage) ; comparaison, y compris à l'aveugle.
- **Non-objectifs** : comptes et profils, THC/labo, partage social, mode hors ligne.
- **Anti-objectifs** : plus de 2-3 min par moment ; plus de 25 choix visibles d'un coup ; des champs
  obligatoires (tout est facultatif sauf la récolte et la date).

## Approches considérées

- **A. Étendre le smoke report d'Isley en amont** — une seule base, mais parcours lourd dans des modales
  Go/Bootstrap, grosse fonctionnalité à faire accepter, et inutilisable sur le NAS (image officielle
  `dwot/isley:latest`) avant fusion et publication.
- **B/C. PixelStash** — sans récolte ni variété ; écarté (C reste une idée pour plus tard).
- **D. App à part branchée sur Isley — retenue.** Raisons de Matthis : le parcours serait trop lourd pour la
  plupart des utilisateurs d'Isley, et Isley n'est pas retouché. L'API v1 d'Isley lève le défaut des deux
  sources de vérité.

## Décisions

### Lien avec Isley
- **Lecture** (clé `read`) : `/plants` (plants récoltés : statuts Drying, Curing, Success), `/strains`,
  `/plants/{id}/status-history` (date de récolte → durée d'affinage). Isley reste la source des récoltes.
- **Photos** : `GET /plants/{id}/images` (plus récente d'abord ; fichiers sous `/uploads` servis sans clé)
  → illustre la récolte (session en cours, cartes).
- **Photo de la tête** (Matthis photographie la plus belle tête de chaque récolte) — validé 20/12 : à l'étape
  Aspect, deux choix, **garder la dernière photo d'Isley** (vignette affichée, présélectionnée — cas d'une récolte
  déjà dégustée) ou **prendre une nouvelle photo**. Une nouvelle photo est envoyée à Isley par `POST /plants/{id}/images` (clé `write`)
  avec la description « judgeWeed · tête ». Choix de l'image affichée : photo « tête » la plus récente, sinon
  dernière photo du plant, sinon dessin de tête. Une photo déposée directement dans Isley avec cette description
  est reconnue de même. Les photos ne vivent que dans Isley.
- **Écriture** (clé `write`) : à la validation du verdict d'une dégustation normale, `POST
  /plants/{id}/smoke-reports` : note = verdict ; méthode ; critères existants = curseurs du **pic**
  (tête ↔ corps → « Énergie ↔ corps », clarté ↔ brouillard → « Clarté », puissance → « Puissance »,
  correspondance par nom via `/smoke-criteria`, critère absent = ignoré) ; texte = mot-résumé + 3 arômes
  principaux + lien vers la fiche. Correction ultérieure → mise à jour du **même** report (id conservé).
- **Un report par dégustation, sans limite**, distingués par la date.
- **Rien n'est envoyé** sans note de verdict, pour l'aveugle, ni pour l'avis d'une autre personne.
- Isley injoignable : la dégustation est enregistrée quand même, l'envoi est marqué « en attente » et
  rejouable.

### Parcours normal (une récolte)
Contexte → aspect → nez (bocal, puis effrité) → bouche → effet montée (~15 min) → pic (~45-60 min) →
fin (fin d'effet ou lendemain) → verdict. Rappels à +15 et +45 min après la bouche (réglables). Chaque
étape se remplit en retard ou se saute ; chaque réponse est enregistrée sur le serveur dès sa saisie.
Saisie « famille d'abord, précision ensuite » pour arômes et ressentis (socle §5.2, §5.4).

### Parcours aveugle (deux récoltes) — usage secondaire
- **Le nom dans le carton** : l'app fait écrire l'initiale de chaque variété à l'intérieur du carton
  du filtre, avant de rouler (au milieu, au crayon). Mélange les yeux fermés, puis A et B écrits sur le
  papier. L'app ne connaît pas la correspondance.
- **Uniquement le joint** : pour chaque passage A, B, B, A — nez à cru (joint non allumé) puis bouche ;
  une seule fiche par échantillon, le second passage complète ou corrige. Puis « je préfère A / B /
  égalité ».
- **Révéler** : Matthis déroule les cartons et indique « A = … » ; l'app affiche les deux fiches côte à
  côte avec les notes des sessions normales de ces récoltes (aspect compris).
- Pas d'aspect, pas de nez assisté, pas d'effet en aveugle. Écartés : tirage par l'app, photo, QR.

### Accès
LAN et tailnet uniquement, HTTPS par Nginx Proxy Manager. Pas d'authentification (comme PixelStash),
pas de mode hors ligne.

### Ordre de livraison
1. 28/12 : parcours normal, fiche d'une dégustation, envoi vers Isley.
2. 30/12 : parcours aveugle + confrontation simple.
3. Plus tard : profil de récolte, comparaison, synthèse variété, vue croisée, filtre par dégustateur.

## Direction artistique (validée 20/12)

Maquette de référence : [`mockups/tour3-accueil.html`](../../../mockups/tour3-accueil.html). Minimaliste, esprit
Vivino · Leafly · Bearable : fond blanc vert-de-gris `#f8f9f6`, encre `#1e2b23`, vert sapin `#2d5a43`, aplat menthe
`#cfe8d7`, étoiles ambre `#e0a100` ; Avenir Next (repli système). Accueil : un aplat menthe en haut (feuille blanche
à nervures fines) qui porte « judgeWeed » et la session en cours (photo, nom, heure de la bouche, minuteur, sans
barre) ; « Dernières dégustations » en cartes vitrine à photo qui défilent sur le côté ; **Hall of fame** (3
récoltes les mieux notées) ; **Ton palais** (arômes les plus cités, position tête ↔ corps des dégustations notées
4 ★ et plus) — ces deux blocs n'apparaissent qu'avec assez de dégustations ; en bas, « Nouvelle dégustation » et
l'aveugle en bouton icône. Écartés : tour 1 (carnet de cave, bocal pixel, labo de nuit) et 5 des 9 accueils du
tour 2 (historique git).

## Choix techniques (appel de Claude, corrigeable)
Même pile que PixelStash : Node + Express + SQLite (better-sqlite3), front sans framework, PWA
(écran d'accueil), Docker. Listes du socle en **données initiales** (fichier de graines), pas en dur dans
les écrans. Clés Isley en variables d'environnement. Sauvegarde : base déclarée dans `SQLITES=` de
`backup-dumps` et fichiers vifs exclus de kopia (règle 3 du NAS).

## Laissé au constructeur
Modèle de données exact, écrans précis (après le passage UX/DA), forme des rappels (minuteur à l'écran,
notification si le navigateur le permet), graphiques.
