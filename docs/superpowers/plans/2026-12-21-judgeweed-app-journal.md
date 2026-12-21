# Journal d'exécution — plan 2026-12-21-judgeweed-app (décisions et constats)
Spec: docs/superpowers/specs/2026-12-20-degustation-design.md (lisible). Branche feature/app depuis main@efc931e.
Pre-flight:
- T2→T3 createIsley/listHarvestedPlants/listImages : cohérent.
- T3→T4 Harvest{plant_id,name,strain,harvested_at,cure_days,photo_url} consommé par createSession(plants) : la route reçoit des plant_ids. Ruling: POST /api/sessions prend `plant_ids`, la route les résout via le service récoltes (cache) avant createSession — le module reste pur sur la base — coût si faux : une lecture Isley de plus à la création.
- T4→T6 saveStep déclenche la synchro : Ruling: le déclenchement vit dans la route PUT (app.js), pas dans saveStep (src/sessions.js ne connaît pas Isley) — coût si faux : aucun, même comportement observable.
- T6→T9 retryPending appelé par GET /api/home : cohérent.
- T5→T10 timeline : cohérent. T8 réutilise createSession (mode blind) : cohérent.
Task 1: Ruling: le socle annonce 25 arômes mais en liste 26 (5+3+8+5+5) — on garde les 26 libellés listés, le test vérifie 26 — coût si faux : un arôme en trop dans le sélecteur.
Task 1: Ruling: Node 22 LTS au lieu de Node 20 — Node 21 (défaut nvm) oblige à compiler better-sqlite3 et la licence Xcode n'est pas acceptée ; 22 a des binaires précompilés — coût si faux : aucun, l'image Docker passera aussi en node:22.
Task 1: complete (commits efc931e..f96fea1, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 44.799625)
Task 2: complete (commits f96fea1..d8a456a, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 58.025375)
Task 3: complete (commits d8a456a..956fb3c, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 117.720375)
Task 4: Ruling: « Passer » une étape enregistre {skipped:true} dans ses réponses (effacé dès qu'une vraie saisie arrive) — la fiche et l'état « passée » en ont besoin — coût si faux : un drapeau en trop dans le JSON.
Task 4: complete (commits 956fb3c..6d844f0, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 161.2505)
Task 5: complete (commits 6d844f0..9eef78c, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 164.698167)
Task 6: Ruling: syncSample/retryPending reçoivent le contexte de l'app (ctx) au lieu de (db, isley, publicUrl) — un seul objet porte aussi l'horloge et le registre des synchros — coût si faux : aucun, interface interne.
Task 6: complete (commits 9eef78c..dc0abb4, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 208.824833)
Task 7: complete (commits dc0abb4..5c58be5, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 230.07625)
Task 8: Ruling: blind_candidates stocke l'instantané des deux récoltes (plant_id, nom, variété, date, photo) et non leurs seuls id — cartons et révélation fonctionnent sans rappeler Isley — coût si faux : une photo changée entre-temps dans Isley n'est pas reprise.
Task 8: complete (commits 5c58be5..987ab44, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 244.822917)
Task 9: Ruling: hall of fame = meilleure note de chaque récolte (pas la dernière), ex aequo départagés par la date la plus récente — « les mieux notées » — coût si faux : une récolte décevante à la 2e dégustation reste au podium.
Task 9: complete (commits 987ab44..bc79e12, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 301.194625)
Task 12: Ruling: exécutée avant les tâches 10-11 — l'agent UX n'a pas fini la maquette dont dépend le front, et l'image ne dépend pas de l'interface — coût si faux : aucun.
Task 12: Ruling: Step 1 (docker build/run) non exécutable — Docker absent du Mac ; construction et /api/health vérifiés au déploiement sur le NAS (arrêt 2) — coût si faux : un défaut de Dockerfile découvert au déploiement.
Task 12: complete (commits bc79e12..da09e76, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 371.834959)
Task 10: Ruling: le portage du front (tâches 10-11) est confié à un agent dédié, briefé par docs/api.md et la maquette tour3-parcours.html — l'écran à écran est volumineux et mécanique ; le contrat d'API figé limite les écarts — coût si faux : écarts visuels à reprendre ; vérification finale par moi (captures Chrome) et par la relecture de branche.
Task 10: Ruling: /api/home renvoie active = {session, samples, cartons} (forme de getActiveSession) et non {session, sample, mouth_at} — le front l'utilise tel quel — coût si faux : aucun.
Task 11: Ruling (agent front): l'avancement A-B-B-A est stocké dans raw_nose sous passage_<n>_at / passage_<n>_passe — aucune route dédiée, relu au rechargement — coût si faux : clés techniques dans les réponses aveugles.
Task 11: Ruling (agent front): initiales des cartons non modifiables à l'écran (fournies par le serveur) — contrat d'API sans édition — coût si faux : Matthis ne peut pas choisir ses propres initiales.
Task 10-11: vérification réelle par l'agent (Chrome 390×844, captures tmp/shots/01-43) et relue par moi (06, 09, zz) ; défaut vu : graphique d'effet de la fiche, un des 3 points du pic semble absent.
Task 10: complete (commits da09e76..3993c9e, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 369.99525)
Task 11: complete (commits a1016a0..3993c9e, tests: .superpowers/sdd/2026-12-21-judgeweed-app/t.sh → # duration_ms 367.256541)
Final review: reviewer opus, 0 critique, 2 importants, 9 mineurs.
Final: fixed I1 (5xx sur /smoke-criteria bloquait la chaîne de synchro) — test « I1 : une 500 passagère… » RED→GREEN, suite 96/96
Final: fixed I2 (502/503/504, 408, 429 → pending au lieu de error) — test « I2 : un 503… » RED→GREEN, suite 96/96
Final: Ruling: M1 regradé Important (une étoile touchée créait un report Isley avant « Valider » ; note retirée ou « noté par » changé = faux report qui fausse les moyennes) — fixed : création du report seulement quand le verdict porte validated:true (bouton Valider), puis PATCH au fil de l'eau ; tests existants mis à jour pour valider — test « M1 : toucher une étoile… » RED→GREEN, suite 96/96 — coût si faux : un verdict jamais validé n'atteint pas Isley.
Final: Ruling: M3 regradé Important (sécurité, correctif quasi gratuit) — fixed : chemin limité à [A-Za-z0-9._/-] sans `..`, types image/* uniquement (415 sinon), nosniff — tests « M3 … » RED→GREEN, suite 96/96.
Final: minor (deferred): M2 graphique de la fiche — points du pic superposés quand deux curseurs ont la même valeur (décaler de ±6 px).
Final: minor (deferred): M4 context.date invalide → 500 au lieu de 400.
Final: minor (deferred): M5 date antidatée > 24 h → session close dès sa création.
Final: minor (deferred): M6 drapeau closePrevious resté levé après un retour arrière → clôt une session sans redemander.
Final: minor (deferred): M7 kv() de la fiche n'échappe pas texture/persistance/cendre/montée/descente (valeurs du catalogue aujourd'hui).
Final: minor (deferred): M8 file d'envoi en mémoire seulement (onglet tué hors ligne = saisies perdues, bandeau prévient) ; 500 serveur abandonnée sans message.
Final: minor (deferred): M9 toast « Minuteur lancé » même si la bouche est restée en file hors ligne (minuteur décalé au rejeu).
Final: minor (deferred): note retirée ou « noté par » changé APRÈS validation : le report reste dans Isley (pas de suppression automatique).
Final: Ruling (écarté par la revue) : pas d'authentification — choix du plan (LAN + tailnet) ; ne jamais exposer publiquement.
Final: vérification réelle après correctifs — parcours normal Chrome 390×844 sur base neuve : fiche « Envoyé à Isley · smoke report #1001 », samples.isley_status=sent, aucune erreur console/serveur.
