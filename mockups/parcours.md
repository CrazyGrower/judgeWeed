# Dégustation guidée : orchestration des écrans

*20/12/2026 · passe UX/DA, à valider par Matthis.
Sources : [socle fonctionnel](../docs/socle/2026-12-20-socle-fonctionnel.md) (listes §5, déroulé §4) et
[conception](../docs/superpowers/specs/2026-12-20-degustation-design.md) (décisions finales, qui priment).
Maquettes : [index.html](index.html).*

> Les choix qui viennent de moi, et que les deux documents ne tranchent pas, sont marqués **〔proposition〕**.
> La liste complète est au §9.

---

## 1. Les règles qui guident chaque écran

- **Une main, pendant qu'on fume.** Les actions sont en bas de l'écran, avec des cibles d'au moins 48 px (58 px pour
  les boutons principaux). Le haut de l'écran ne sert qu'à lire.
- **2 à 3 minutes par moment.** Chaque écran tient en un geste de défilement au plus.
- **« Passer » est toujours visible**, à gauche du bouton principal. Seules la récolte et la date sont obligatoires.
- **Jamais plus de 25 choix visibles d'un coup.** Arômes et ressentis se saisissent en deux temps : on choisit la famille,
  puis on précise si on veut.
- **Un chemin, peu d'options.** Ce qui est rare (dose, « noté par », texte libre) reste replié.

## 2. Les écrans

| # | Écran | Rôle | Contenu | Sorties |
|---|---|---|---|---|
| 1 | **Accueil** | point d'entrée | session en cours, si elle existe (minuteur et prochaine étape) · 3 dernières dégustations (note, mot, état de l'envoi à Isley) | *Nouvelle dégustation* (bouton principal) · *À l'aveugle* (secondaire) · une carte → sa fiche |
| 2 | **Contexte** | rattacher à une récolte | liste des récoltes lues dans Isley (nom, date de récolte, **durée d'affinage calculée**) · méthode · jours sans fumer · seul/accompagné · replié : dose, noté par, date | *Commencer* → Aspect |
| 3 | **Aspect** | au bocal | 20 cases en 4 groupes, plus le givre de 1 à 5 *(même composant de cases que partout ailleurs, pas maquetté à part)* | → Nez |
| 4 | **Nez** | au bocal, puis effrité | deux onglets dans le même écran, *1 · Au bocal* et *2 · Effrité* · 5 familles → précision · intensité 1-5 | *Effrité* puis *Suivant* → Bouche |
| 5 | **Bouche** | 2-3 premières bouffées | même sélecteur d'arômes · fidélité au nez · texture · persistance · cendre *(non maquetté : mêmes composants)* | **démarre le minuteur** → Session en cours |
| 6 | **Session en cours** | le point de retour | grand minuteur (« depuis la bouche ») · rappel courant · étapes avec leur état (faite, maintenant, plus tard, en retard) | *Noter le pic* / *Verdict* (selon l'heure) · *Plus tard* → Accueil · une étape → son écran |
| 7 | **Effet : montée / pic / fin** | +15 min, +45 min, fin d'effet ou lendemain | 3 curseurs à 5 crans (tête ↔ corps, énergie ↔ sédation, clarté ↔ brouillard) · puissance 1-5 · ressentis en deux temps · selon le moment : délai de montée, ou durée totale et descente | *Enregistrer* → Session en cours |
| 8 | **Verdict** | à la fin | note 1-5 · journée / fonctionnel / soirée / coucher · recultiver oui / peut-être / non · un mot · replié : texte libre | *Valider · Isley* → Fiche |
| 9 | **Fiche** | relire | tout ce qui a été saisi, état de l'envoi à Isley | *Corriger* (rouvre une étape) · *Accueil* |
| A1-A7 | **Aveugle** | voir §6 | récoltes → cartons → mélange → passages A-B-B-A → préférence → révéler → confrontation | |

Dans une session, **un minuteur reste visible dans l'en-tête de chaque étape**. Le toucher ouvre *Session en cours*.

## 3. Les transitions du parcours normal

```
Accueil ─► Contexte ─► Aspect ─► Nez (bocal → effrité) ─► Bouche ─► SESSION EN COURS ─► Verdict ─► Fiche ─► (Isley)
                                                                  ▲   │   ▲
                                                 rappel +15 ──────┘   │   └────── rappel +45
                                                      Montée ◄────────┼────────► Pic
                                                                      └────────► Fin (fin d'effet ou lendemain)
```

- De *Contexte* à *Bouche*, le fil est linéaire : on enchaîne au bocal, sans attendre.
- Après la bouche, **tout repasse par *Session en cours*** : c'est un tableau de bord, pas une étape. Chaque moment
  d'effet s'ouvre depuis elle et y revient après *Enregistrer* ou *Passer*.
- *Passer* ne supprime rien : l'étape reste ouverte et on peut la remplir plus tard depuis la session.
- *Retour* (en haut à gauche) ne perd jamais de saisie : chaque réponse est enregistrée sur le serveur dès qu'on la touche.

## 4. Le temps : minuteur, rappels, retard, téléphone fermé

### Le minuteur
- **Il part de la bouche** : à la validation de l'étape, ou à son *Passer*, puisque ce sont les premières bouffées dans
  les deux cas. **〔proposition〕**
- Il se calcule à partir de **l'heure enregistrée sur le serveur**, pas d'un compteur dans la page. Téléphone verrouillé,
  onglet fermé ou batterie à plat : au retour, il affiche le temps réel.

### Les rappels (+15 et +45 min, réglables)
- **Toujours à l'écran** : le minuteur, un bandeau « C'est l'heure du pic » dans *Session en cours*, une bulle sur
  n'importe quel écran au passage de +45 avec un bouton *Noter*.
- **Notification et vibration en plus**, si le navigateur le permet (sur iPhone, seulement quand l'app est installée sur
  l'écran d'accueil). Rien ne doit dépendre de la notification. **〔proposition〕**

### Revenir en retard
Chaque moment d'effet a une fenêtre **〔proposition〕** :

| Moment | « Plus tard » | « Maintenant » | « En retard · encore utile » |
|---|---|---|---|
| Montée | avant +12 min | +12 à +30 min | après +30 min, jusqu'à ce que le pic soit noté |
| Pic | avant +40 min | +40 à +75 min | après +75 min |
| Fin | jusqu'à +2 h | après +2 h, ou le lendemain matin | (pas de retard) |

- En retard, l'étape **reste remplissable** et le fait de l'avoir notée tard est enregistré (l'heure de saisie est
  conservée). Aucune relance insistante : une seule bulle par rappel.
- Une montée jamais notée devient silencieusement « passée » une fois le pic enregistré : on ne rattrape pas une
  montée une heure après. **〔proposition〕**

### Fermer le téléphone, rouvrir l'app
- **Rouvrir l'app pendant une session active la rouvre directement sur *Session en cours***, pas sur l'accueil.
  **〔proposition〕**
- **Le lendemain** : l'accueil montre la session en haut, avec « fin à noter ». La session reste ouverte **24 h**,
  puis se clôt d'elle-même. Les étapes non remplies sont alors « passées », et la fiche reste valide. **〔proposition〕**
- **Fin de session** (29/12, après la première vraie dégustation) : verdict validé + fin notée ferment la session
  aussitôt ; « Terminer la session » la ferme à tout moment. Les 24 h ne sont plus que le filet.
- **Une seule session active à la fois.** En démarrer une autre propose d'abord de clore la première. **〔proposition〕**
- **Réseau perdu** (pas de mode hors ligne, c'est une décision) : un bandeau discret dit « pas enregistré, reconnecte-toi
  au Wi-Fi ou au VPN ». La réponse en cours est gardée dans la page et renvoyée dès que la connexion revient. Ce n'est
  pas un mode hors ligne : rien ne survit à la fermeture de l'onglet sans réseau. **〔proposition〕**

## 5. Le sélecteur en deux temps (arômes et ressentis)

- Les familles s'affichent en grille de deux colonnes, avec de grosses tuiles : 5 pour les arômes, 3 pour les ressentis.
- **Toucher une famille la coche et la déplie** juste sous sa rangée, avec ses précisions.
- **Une seule famille dépliée à la fois** : en cocher une autre replie la précédente, qui garde ses précisions et affiche
  « 2 précisés » ou « sans plus ». Au maximum, on voit 5 familles et 8 précisions (Végétal), soit **13 choix**, sous la
  limite de 25. **〔proposition〕**
- Une famille cochée mais repliée se rouvre d'une touche. Une famille dépliée qu'on touche à nouveau se décoche avec ses
  précisions. **〔proposition, à surveiller : risque de décocher par erreur ; repli possible : décocher seulement par
  une petite croix〕**
- **Une famille sans précision est une réponse complète** (« fruité, sans plus »). La fiche l'écrit ainsi.
- La précision libre (« mangue très mûre ») se replie sous *Plus* : elle n'est pas maquettée.

## 6. Le parcours aveugle : « le nom dans le carton »

Usage secondaire (le 30/12 : MWHS #1 contre Livers Big Brussels). **Uniquement le joint** : pas d'aspect, pas de nez
assisté, pas d'effet. L'app **ne connaît jamais** la correspondance avant qu'on la lui dise.

| Étape | Écran | Ce que fait Matthis | Ce que fait l'app |
|---|---|---|---|
| A1 | **Récoltes** | choisit les deux récoltes | propose l'initiale de chacune (M, L). Si les initiales se confondent (Old School Mango Haze #1 contre #2), elle propose « 1 » et « 2 » à la place, et on peut les modifier. **〔proposition〕** |
| A2 | **Cartons** (×2) | écrit l'initiale dans chaque carton, puis roule | montre le carton déplié et la zone où écrire : **au milieu, sur la face intérieure, au crayon**, jamais au bord ni près des plis côté bouche. Un écran par carton, un bouton « M écrit · rouler ». |
| A3 | **Mélange** | mélange les deux joints les yeux fermés, puis écrit A et B sur le papier | un seul écran, un seul bouton : « A et B écrits ». |
| A4 | **Passages A · B · B · A** | pour chaque passage : nez à cru (joint non allumé), puis bouche (premières bouffées) | un bandeau de 4 cases montre le passage en cours. Deux grosses tuiles, *Nez à cru* et *Bouche*, ouvrent le sélecteur d'arômes habituel, titré « Échantillon A ». **Une seule fiche par échantillon** : au 2ᵉ passage, la tuile rouvre la fiche déjà remplie, à compléter ou corriger. L'ordre et l'heure de chaque passage sont enregistrés. |
| A5 | **Préférence** | A / égalité / B | trois gros boutons. |
| A6 | **Révéler** | déroule les cartons, touche « A = M » ou « A = L » | déduit B. Rien d'autre à saisir. |
| A7 | **Confrontation** | lit | deux colonnes A et B : les notes prises en aveugle, face aux notes de la **dernière session normale** de chaque récolte (aspect compris), et la préférence mise en avant. Rien n'est envoyé à Isley. |

- *Passer* existe à chaque passage (A4). Les autres étapes ne sont qu'un geste.
- **Option non maquettée, à trancher : le pari.** Avant de révéler, « je pense que A = … M / L / je ne sais pas ».
  Le pari sert directement l'objectif « est-ce que je reconnais une variété à l'aveugle », mais ajoute un écran, à
  l'encontre de « peu d'options ». **〔proposition〕**

## 7. La fiche d'une dégustation

De haut en bas, lisible en un défilement :

1. **En-tête** : récolte, date et heure, affinage, méthode, jours sans fumer, compagnie ; note, mot-résumé, usage,
   « recultiver ».
2. **État de l'envoi à Isley** (§8).
3. **Aspect** : étiquettes cochées et givre.
4. **Nez** : une ligne par passe (au bocal, effrité) avec son intensité. Chaque famille porte ses précisions, ou « sans
   plus ».
5. **Bouche** : arômes, fidélité au nez, texture, persistance, cendre.
6. **Effet** : une petite courbe des 3 curseurs sur montée → pic → fin, la puissance à chaque moment, les ressentis du
   pic, le délai de montée, la durée et la descente.
7. *Corriger* rouvre l'étape choisie. **Une correction met à jour le même smoke report dans Isley** (son identifiant est
   conservé).

Les étapes passées n'apparaissent pas : pas de sections vides. **〔proposition〕**

## 8. L'envoi à Isley

| État | Quand | Affichage (fiche, et badge sur la carte de l'accueil) |
|---|---|---|
| **Envoyé** | verdict validé avec une note, Isley a répondu | « Envoyé à Isley · smoke report #212 · une correction mettra à jour ce même report » |
| **En cours d'envoi** | une à deux secondes | « Envoi à Isley… » |
| **En attente** | Isley injoignable | « Isley injoignable · en attente. La dégustation est enregistrée ; l'envoi sera rejoué. » + *Réessayer*. Nouvel essai automatique toutes les 10 min tant que l'app est ouverte, et à chaque ouverture. **〔proposition〕** |
| **Pas d'envoi** | verdict sans note, session à l'aveugle, ou avis d'une autre personne (« noté par ») | « Pas d'envoi à Isley : aucune note de verdict. » Le bouton du verdict dit alors *Valider* au lieu de *Valider · Isley*. |

Le verdict peut se valider **avant** l'étape « fin » (le lendemain). La fin notée ensuite met à jour le même report.
**〔proposition, cohérente avec « une correction met à jour le même report »〕**

## 9. Récapitulatif des propositions à valider

1. Le minuteur part de la bouche, même passée (§4).
2. Les rappels s'affichent toujours à l'écran ; la notification n'est qu'un plus (§4).
3. Les fenêtres « maintenant » et « en retard » de chaque moment (§4).
4. Une montée non notée devient « passée » une fois le pic enregistré (§4).
5. Rouvrir l'app pendant une session ouvre *Session en cours* (§4).
6. La session se clôt d'elle-même au bout de 24 h, et une seule session est active à la fois (§4).
7. Réseau perdu : un bandeau et un renvoi automatique, sans mode hors ligne (§4).
8. Sélecteur : une seule famille dépliée à la fois, sous sa rangée ; toucher à nouveau une famille dépliée la décoche (§5).
9. Contexte : seuls la récolte, la méthode, les jours sans fumer et la compagnie sont visibles ; la dose, « noté par » et
   la date restent repliés (date = maintenant) (§2).
10. Aveugle : des initiales de repli si les deux récoltes se confondent (§6).
11. Aveugle : le pari avant de révéler, optionnel et non maquetté (§6).
12. Fiche : les étapes passées sont masquées (§7).
13. Isley en attente : nouvel essai automatique toutes les 10 min, et à chaque ouverture (§8).
14. Verdict validable avant la fin ; la fin met à jour le report (§8).

## 10. Ce que les maquettes ne montrent pas

- Les écrans *Aspect*, *Bouche*, *Montée* et *Fin*. Ils réutilisent les composants maquettés (cases, sélecteur en deux
  temps, curseurs).
- Le profil de récolte, la comparaison libre, la synthèse par variété et la vue croisée (livraison 3, plus tard).
- Les réglages (délais des rappels).
- Le panneau à gauche des maquettes (sauter d'écran, avancer le minuteur de 5 min, simuler Isley injoignable) ne sert
  qu'à la démonstration. Sur téléphone, il s'ouvre par la petite languette ☰ au bord droit.
- Une adresse comme `da-1-carnet-de-cave.html#peak` ouvre directement un écran.

## Directions artistiques — premier tour écarté (20/12, Matthis)

Le découpage des écrans et le parcours plaisent ; **aucune des trois DA n'est retenue** :
- **Carnet de cave** — trop « vin ».
- **Bocal pixel** — l'idée PixelStash se comprend, mais trop lourd, pas lisible.
- **Labo de nuit** — fait « interface générée par IA ».

Prochaine étape : partir de références que Matthis aime (apps de notation vin, bière, café, cannabis…).
