# judgeWeed — dégustation guidée

App web pour déguster une récolte comme un vin : un parcours guidé sur téléphone pendant la session,
des listes fermées d'arômes et d'effets, des moments imposés (montée, pic, fin), et un mode à l'aveugle.
Branchée sur [Isley](https://github.com/dwot/isley) par son API v1 : elle y lit les récoltes et y dépose
un smoke report résumé à la fin de chaque dégustation.

État : serveur et interface en cours de développement (branche `feature/app`) ; DA validée ([`mockups/tour3-accueil.html`](mockups/tour3-accueil.html)).

## Documents

- [Socle fonctionnel](docs/socle/2026-12-20-socle-fonctionnel.md) — pourquoi, critères et listes, décisions (§7-§8)
- [Conception](docs/superpowers/specs/2026-12-20-degustation-design.md) — cadre, approches, décisions techniques
- [Plan général](docs/superpowers/plans/2026-12-20-plan-general.md) — étapes et ordre de livraison

## Lancer en local

```bash
nvm use            # Node 22 (.nvmrc) — better-sqlite3 y a un binaire précompilé
npm install
ISLEY_FAKE=1 npm start        # faux Isley en mémoire, http://localhost:3000
ISLEY_FAKE=1 ISLEY_FAKE_DOWN=1 npm start   # Isley injoignable (envois « en attente »)
npm test
```

## Configuration

| Variable | Rôle |
|---|---|
| `ISLEY_URL` | Adresse d'Isley vue du serveur (ex. `http://isley:8080`) |
| `ISLEY_KEY` | Clé API Isley, portée `write` (Réglages → API) — ne quitte jamais le serveur |
| `PUBLIC_URL` | Adresse de judgeWeed, pour le lien vers la fiche dans le smoke report |
| `DB_PATH` | Base SQLite (défaut `data/judgeweed.db`) — à sauvegarder par `sqlite3 .backup`, jamais par copie à chaud |
| `PORT` | Port HTTP (défaut 3000) |

Sans `ISLEY_URL` + `ISLEY_KEY` ni `ISLEY_FAKE=1`, le serveur refuse de démarrer.

## Docker

```bash
docker compose up -d --build   # lit ISLEY_URL, ISLEY_KEY, PUBLIC_URL dans l'environnement ou .env
```

Le conteneur tourne en utilisateur `node` (uid 1000) : `./data` doit lui appartenir.
