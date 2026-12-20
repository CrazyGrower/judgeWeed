# Dégustation guidée — socle fonctionnel

*20/12/2026 · statut : socle fonctionnel validé par Matthis · **où construire : à trancher** (Isley en upstream ou app à part, §7) ·
le développement, et le brainstorming des points ouverts (§8), se feront dans une autre session*

## 1. Pourquoi

Jusqu'ici, les avis sur les récoltes se résument à « bonne » ou « pas terrible », notés au feeling. Le smoke report d'Isley
(fonctionnalité écrite par Matthis, août 2026) ne propose que des notes chiffrées et un texte libre : rien ne guide la
dégustation, et deux reports ne se comparent pas vraiment.

L'objectif est de **déguster comme on déguste un vin** : un cadre de critères reconnu, un vocabulaire fixe d'arômes et
d'effets, des moments imposés. Avec plusieurs dégustations, on doit pouvoir répondre à :
- quel **type d'effet** je préfère vraiment (clair et stimulant, ou corps) ;
- quelle variété ou quelle récolte vaut d'être recultivée ;
- est-ce que je reconnais une variété **à l'aveugle** d'après mes notes.

Premier usage réel : la pause du 22 au 28/12, puis MWHS #1 le 28/12, Livers « Big Brussels » le 29/12, les deux
côte à côte à l'aveugle le 30/12 (A, B, B, A) ; les deux Old School Mango Haze plus tard.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Guider une dégustation pas à pas, sur téléphone, pendant la session.
- Des listes fermées d'arômes et d'effets, issues des cups, de la science et du vocabulaire Mephisto.
- Rattacher chaque dégustation à une **récolte** (un plant récolté), pour connaître la durée d'affinage.
- Comparer : deux dégustations d'une même récolte, ou deux récoltes entre elles, y compris en session à l'aveugle.

**Non-objectifs**
- Plusieurs dégustateurs avec des profils : Matthis est le seul à noter. Un simple champ « noté par » suffit pour
  consigner l'avis d'un autre.
- Taux de THC, analyses de labo, partage social, classement public.

**Anti-objectifs** (raté même si ça fonctionne)
- Un formulaire qui prend plus de **2-3 minutes par moment** ou qui empêche de profiter de la session.
- Des listes de plus de 25 choix affichées d'un coup : illisible.
- Des champs obligatoires partout : **tout est facultatif** sauf la récolte et la date.

## 3. Ce qui existe déjà

- **Isley** (fork de Matthis) : `smoke_report` rattaché à un plant récolté (statut Drying, Curing ou Success) ;
  note globale 1-5, texte libre, méthode de consommation, et scores 1-5 sur des critères personnalisables
  (`smoke_report_criterion`). Critères actuels : Arôme, Goût, Effet, Énergie (haut) ↔ corps (bas),
  Clarté (haut) ↔ brouillard (bas), Puissance, Durée, Combustion. La page d'une variété fait la moyenne de ses récoltes
  (dernier report de chaque plant). Durée d'affinage calculée depuis la date de récolte.
- **PixelStash** (`zenWeedJar`) : étagère de pots en pixel art, stock en grammes, pochons, statistiques. Aucune notion
  de dégustation ni de lien avec Isley.

## 4. Déroulé d'une dégustation

Une **session** = une date, une heure, un contexte, et **un ou plusieurs échantillons** (un échantillon = une récolte
dégustée). Les 28 et 29/12 sont des sessions à un échantillon ; le 30/12 est une session à deux échantillons,
à l'aveugle.

| Étape | Quand | Contenu |
|---|---|---|
| 0. Contexte | avant | voir §5.0 |
| 1. Aspect | au bocal | §5.1 |
| 2. Nez | au bocal, puis effrité | §5.2 |
| 3. Bouche | 2-3 premières bouffées | §5.3 |
| 4a. Effet — montée | ~15 min | §5.4 |
| 4b. Effet — pic | ~45-60 min | §5.4 |
| 4c. Effet — fin | fin d'effet ou lendemain matin | §5.4 |
| 5. Verdict | à la fin | §5.5 |

- **Guidage dans le temps** : après la bouche, l'outil indique quand revenir (rappel à +15 min et +45 min, réglable).
  On peut remplir une étape en retard ou la sauter.
- **Saisie interrompue** : une dégustation se remplit en plusieurs fois sur 1-2 heures, voire le lendemain pour
  l'étape « fin ». Rien ne doit se perdre si on ferme le téléphone.
- **Session à l'aveugle** : les échantillons portent un code (A, B…) ; la récolte réelle reste masquée jusqu'au
  bouton « révéler ». L'ordre de passage est noté (ex. A, B, B, A). En aveugle, on peut ne noter que aspect, nez,
  bouche et verdict.

## 5. Les critères

Légende de l'origine : 🔬 étude Isaacson et al., PLOS One 2025 (25 termes d'arôme) · 🍬 vocabulaire fréquent des fiches Mephisto ·
les axes aspect/arôme/goût/effet/combustion viennent des grilles de cups (High Times, Emerald Cup, Leaf Bowl,
American Autoflower Cup).

### 5.0 Contexte
Récolte dégustée (→ variété, durée d'affinage calculée) · date et heure · méthode (vapo + température, joint, pipe,
bang, autre) · dose (nombre de bouffées ou quantité) · **jours sans fumer** · seul ou accompagné · à l'aveugle oui/non ·
noté par (moi par défaut, ou un prénom).

### 5.1 Aspect — 20 choix, cases à cocher
- Structure : aérée · compacte · dure comme la pierre · golf balls · colas empilés · queues de renard · popcorn
- Résine : givré · collant/gras · trichomes brillants
- Couleurs : vert clair · vert foncé · violet · rose/rouge · doré · pistils orange
- Finition : manucure propre · feuilles restantes · trop sec · humide
- Défauts (si présents) : graines · moisissure · odeur d'herbe coupée
- Note : givre 1-5.

### 5.2 Nez — 25 arômes en 5 familles, saisie en deux temps
Même liste pour le nez et la bouche.

| Famille | Arômes précis |
|---|---|
| **Fruité** | Agrumes 🔬🍬 · Tropical (mangue, ananas) 🔬🍬 · Baies (fraise, myrtille) 🔬 · Fruits (raisin, pêche, poire) 🔬🍬 · Acidulé 🍬 |
| **Sucré** | Bonbon 🔬🍬 · Crémeux/vanille 🔬🍬 · Pâtisserie/gâteau 🔬🍬 |
| **Végétal** | Herbes aromatiques 🔬 · Menthe/camphre 🔬🍬 · Herbe verte/citronnelle 🍬 · Foin/paille 🔬 · Pin/résineux 🔬🍬 · Bois (cèdre, santal) 🔬 · Thé noir 🔬 · Floral 🔬🍬 |
| **Épicé & terre** | Poivre 🔬🍬 · Épices douces 🔬 · Encens/Haze 🍬 · Terreux 🔬 · Grillé/noisette 🔬 |
| **Funk** | Gaz/carburant 🔬🍬 · Skunk 🔬🍬 · Fromage/animal 🔬🍬 · Chimique/plastique 🔬🍬 · Renfermé/moisi 🔬 (signal de défaut) |

- **Saisie en deux temps** (règle UX de Matthis) : on choisit d'abord une ou plusieurs **familles** ; seules les
  familles choisies se déplient pour préciser. Une famille sans précision est une réponse valide (« fruité, sans plus »).
- Deux passes : **au bocal** et **effrité**, chacune avec ses arômes et une intensité 1-5.
- Précision libre facultative (« mangue très mûre »).
- Écarts assumés vis-à-vis de l'étude : *cakey* et *doughy* fusionnés, *ammonia* et *vomit/fecal* retirés,
  *herbal* découpé (recommandation de l'étude elle-même).

### 5.3 Bouche
- Arômes : même liste et même saisie en deux temps que le nez.
- Fidélité au nez 1-5.
- Texture : douce · crémeuse · sèche · âpre/gratte · piquante · fait tousser.
- Persistance : courte · moyenne · longue.
- Combustion (si fumé) : couleur de la cendre (blanche · grise · noire), régularité.

### 5.4 Effet — 23 ressentis en 3 familles + 3 curseurs, à chaque moment
- **Curseurs** (1-5) : tête ↔ corps · énergie ↔ sédation · clarté ↔ brouillard ; et puissance 1-5.
- **Ressentis, saisie en deux temps** (famille d'abord, puis détail) :
  - Tête : euphorique · rieur · énergisant 🍬 · motivé · créatif 🍬 · concentré 🍬 · sociable/bavard 🍬 · cérébral/pensées qui fusent 🍬 · rêveur 🍬 · planant/psyché 🍬 · tête embrumée 🍬
  - Corps : picotements 🍬 · muscles détendus · corps lourd/fondu 🍬 · couchlock 🍬 · somnolent · fringale 🍬
  - Négatifs : anxieux/paranoïa · cœur rapide · bouche sèche · yeux secs/rouges · mal de tête · fatigue après coup
- Montée (à 4a) : moins de 5 min · 5-15 min · plus de 15 min.
- Fin (à 4c) : durée totale (heures) · descente : nette · douce · fatigue.

### 5.5 Verdict
Note globale 1-5 · usage : journée · fonctionnel 🍬 · soirée · coucher · « je la recultiverais » : oui · peut-être · non ·
un mot pour résumer · texte libre.

## 6. Ce qu'on doit pouvoir lire ensuite

- **Fiche d'une dégustation** : tout ce qui a été saisi, lisible d'un coup d'œil.
- **Profil d'une récolte** : arômes les plus cités (par famille), position moyenne sur les 3 curseurs, ressentis
  dominants, note, évolution avec l'affinage si plusieurs dégustations.
- **Comparaison côte à côte** de 2 échantillons (récoltes ou dégustations), y compris le résultat d'une session à
  l'aveugle : ce que j'ai noté en aveugle face à mes notes des jours précédents.
- **Variété** : synthèse de ses récoltes (comme la moyenne actuelle d'Isley).
- **Vue croisée** : sur un même échantillon, mon avis face à celui des autres personnes notées.

## 7. Approches — où vit l'outil

| Approche | Pour | Contre |
|---|---|---|
| **A. Faire évoluer le smoke report d'Isley** *(recommandée)* | Les données de récolte, de variété et d'affinage y sont déjà ; une seule source de vérité ; c'est la fonctionnalité de Matthis. | Il faut ajouter le multi-choix, les sessions et le guidage à une fonctionnalité qui ne gère que des notes ; Isley doit être pratique sur téléphone pendant la session. |
| **B. Nouvel outil dans PixelStash** | Interface mobile douce, rattachée au pot que l'on fume vraiment. | Ni récolte ni variété ni date d'affinage : il faudrait les dupliquer. Deux sources de vérité. |
| **C. A + résumé dans PixelStash** | Isley garde le détail ; chaque pot de l'étagère affiche une synthèse (note, 3 arômes principaux, curseurs). | Lien Isley → PixelStash à créer ; à faire *après* A. |
| **D. App à part, dédiée à la dégustation** | Libre de son interface mobile et de son rythme ; pas besoin de faire accepter une grosse fonctionnalité par le mainteneur d'Isley ; Isley reste léger. | Récoltes, variétés et dates d'affinage à récupérer depuis Isley (API ou base, lecture seule) ou à ressaisir ; une app de plus à déployer et sauvegarder ; les reports existants d'Isley restent à part. |

**Tranché le 20/12 : D, app à part branchée sur Isley.** Lecture des récoltes, variétés et dates par l'API v1
d'Isley (clé `read`) ; à la fin d'une dégustation, dépôt d'un smoke report résumé dans Isley (note du verdict,
curseurs reportés sur les critères existants, un mot, lien vers la fiche complète), pour que les moyennes par variété
d'Isley continuent de marcher. Raisons (Matthis) : le parcours guidé serait trop lourd pour la plupart des
utilisateurs d'Isley, et Isley n'est pas retouché. Constats du 20/12 : le NAS fait tourner l'image officielle
`dwot/isley:latest`, donc A n'aurait été utilisable qu'après fusion et publication en amont.
*Historique :* A (en contribution upstream) ou D (app à part). Le 20/12, Matthis a
d'abord choisi A en upstream, puis s'est demandé si ce n'était pas trop lourd pour Isley. C (résumé dans PixelStash)
reste une idée pour plus tard, quel que soit le choix.
Compatibilité : les reports existants et les critères personnalisables continuent de marcher ; les 8 critères actuels
restent utilisables.

**Si A en upstream — conséquences**
- Suivre la méthode de la fonctionnalité d'origine, présente dans le dépôt :
  `.claude/specs/2026-08-12-smoke-report-design.md`, `.claude/plans/2026-08-12-smoke-report.md`,
  suivi dans `.superpowers/sdd/2026-08-12-smoke-report/`, `CONTRIBUTING.md`.
- Migrations SQLite **et** Postgres (up + down), numérotées à la suite de l'upstream au moment du développement ;
  à déclarer dans backup/restore et le migrateur SQLite → Postgres (comme la 022).
- Listes d'arômes, d'aspect et d'effets = **données** (graines initiales, modifiables dans les réglages comme les
  critères), pas du code en dur ; libellés traduits dans les 4 langues de `utils/locales/` (en, fr, de, es),
  l'anglais faisant référence. Les termes 🔬 ont leur libellé anglais d'origine dans l'étude.
- Branche locale `feature/smoke-report-star-input` (notation par étoiles) non fusionnée dans `main` : à intégrer ou à
  rebaser avant de commencer.

**Calendrier** : pas d'urgence. Viser une première version utilisable pour les 28-30/12 si le temps le permet ; sinon
ces dégustations se notent sur papier avec les mêmes listes et se ressaisissent ensuite.

## 8. Précisions (validées ou proposées — à approfondir dans la session de développement)

- **Aveugle** *(Matthis)* : on déclare les variétés testées et on les nomme soi-même A et B ; les vrais noms sont
  masqués pendant la saisie jusqu'à « révéler ».
  **Méthode validée le 20/12 — « le nom dans le carton »** : avant de rouler, l'initiale de la variété s'écrit sur la
  face du carton qui finit à l'intérieur de la spirale (au milieu plutôt qu'au bord, idéalement au crayon, pour
  qu'on ne la devine pas par le trou du filtre). Les deux joints sont identiques ; on les mélange les yeux fermés,
  puis on écrit A et B sur le papier. Le hasard vient du mélange, le secret est gardé par le carton : l'app ne
  connaît pas la correspondance. Au moment de révéler, on déroule les cartons et on indique à l'app « A = M » ; elle
  affiche alors la confrontation avec les notes des sessions précédentes. L'app guide les étapes et suit l'ordre
  A-B-B-A. Écartés : tirage par l'app seul (inutile si Matthis roule lui-même), reconnaissance par photo (peu fiable,
  modèle de vision requis), étiquettes QR (fiable mais trop contraignant).
  **Périmètre de l'aveugle (validé 20/12)** : usage secondaire — l'usage principal est la dégustation d'une variété
  à la fois. À l'aveugle, **uniquement le joint** : nez à cru sur le joint non allumé, bouche aux premières bouffées,
  pour chaque passage A-B-B-A, puis « je préfère A / B / égalité », révéler, confrontation. Pas d'aspect (rien à voir
  une fois roulé ; l'aspect des sessions précédentes est repris dans la confrontation), pas de nez assisté, **pas
  d'effet** (les passages enchaînés mélangent les effets). Règle de Matthis : un chemin simple, peu d'options.
- **« A, B, B, A »** *(validé)* : on goûte A, puis B, puis B encore, puis A — pour que l'ordre ne favorise aucun
  échantillon. Une seule fiche par échantillon ; le deuxième passage complète ou corrige la fiche. L'ordre de
  passage est enregistré dans la session.
- **Lien avec Isley (validé 20/12, approche D)** : Isley n'est pas modifié. Chaque dégustation normale terminée
  **crée un smoke report** dans Isley par l'API (clé `write`) à la validation du verdict : note = note du verdict,
  méthode = méthode de la session, critères existants = curseurs du **pic** (tête ↔ corps → Énergie ↔ corps,
  clarté ↔ brouillard → Clarté, puissance → Puissance), texte = mot-résumé + 3 arômes principaux + lien vers la fiche
  complète dans l'app. Une correction ultérieure met à jour **le même** report. **Un report par dégustation, sans
  limite** : deux dégustations d'une même récolte (affinages différents) font deux reports, distingués par leur date
  (Isley ne moyenne que le dernier de chaque plant). Rien n'est envoyé sans note de verdict (obligatoire côté Isley),
  ni pour une session à l'aveugle, ni pour l'avis d'une autre personne (Isley ignore le « noté par »).
- *(Caduc depuis le choix de D — conservé pour mémoire)* **Lien avec l'existant (si A)** : on étend le smoke report plutôt que de créer un objet parallèle. Les anciens reports
  restent lisibles et apparaissent dans les vues avec ce qu'ils contiennent. La note globale devient facultative
  (aujourd'hui `rating` est obligatoire). Dans le nouveau parcours, les curseurs tête ↔ corps, énergie ↔ sédation,
  clarté ↔ brouillard et la puissance remplacent les critères qui font doublon ; les autres critères personnalisés
  restent proposés. La moyenne de la variété reste calculée sur la **note du verdict** (dernier report de chaque plant
  qui en a une).
- **Connexion** *(validé)* : saisie à la maison ou par le VPN (tailnet) uniquement ; sauvegarde automatique au fil de
  l'eau sur le serveur. Pas de mode hors ligne.
- **Avis des autres** *(Matthis)* : on peut noter l'avis d'une autre personne (« noté par » un prénom). Exclu des
  moyennes et profils de Matthis, mais affiché dans une **vue croisée** (mon avis face aux autres sur un même
  échantillon). Filtre par dégustateur prévu dès le départ.

## 9. Laissé au développeur

Modèle de données, technologie, écrans précis, mise en forme des graphiques (radar, barres…), stockage des
listes (fixes ou modifiables dans les réglages), traduction, gestion des rappels (notification ou simple minuteur
à l'écran).

## Sources
- Isaacson SE et al., « Beyond potency: A proposed lexicon for sensory differentiation of *Cannabis sativa* L. aroma »,
  PLOS One 2025 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12539713/
- Grilles de cups : https://www.negriltravelguide.com/HighTimeCannabisCup/pdf_files/CUP%20RULES%20&amp_%20FAQ%20-%20Jamaica%202015.pdf ·
  https://www.greenstate.com/lifestyle/judge-a-weed-cup/ · https://www.greenstate.com/lifestyle/cannabis-contest-judge-notes/
- Vocabulaire Mephisto : comptage sur les onglets produits et fiches CannaDB (16-20/12/2026).
