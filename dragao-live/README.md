# Dragão Live

Application iOS et Android pour suivre le FC Porto. Projet indépendant, sans lien avec le club.

| Dossier | Contenu |
|---|---|
| `app/` | Application Expo (React Native) |
| `server/` | Collecte, API, notifications, assistant (Node, SQLite) |
| `shared/` | Règles communes : classement, forme, alertes, histoire |
| `data/` | Relevé manuel sourcé du 1er janvier 2027 |

Ce qui manque et ce que cela coûte : [SOURCES.md](SOURCES.md).

## Lancer

```sh
cd server && npm ci && npm start            # http://localhost:8787
cd app && npm ci && npx expo start          # aperçu : npm run web
```

L'app marche sans serveur : instantané embarqué, puis résultats lus directement chez openfootball. Pour la relier au serveur :

```sh
EXPO_PUBLIC_API_URL=https://ton-serveur npx expo start
```

Les clés se mettent dans l'environnement du serveur (`server/.env.example`), jamais dans l'app. En local : `node --env-file=.env src/main.ts`.

Les notifications, widgets et activités en direct demandent une version compilée : Expo Go ne suffit pas.

```sh
npx eas-cli build --profile development --platform ios   # ou android
```

## Vérifier

```sh
cd server && npm test && npm run typecheck
cd app && npm run typecheck && npm run build:web
```

## Règles

- Chaque donnée porte sa source et sa date. Une donnée absente s'affiche comme absente.
- Un transfert n'est « officiel » que si la source est officielle. Aucune probabilité n'est affichée.
- Aucun écusson, photo ou son du club : dessins et sons sont originaux.
- `data/supplement.json` ne remplace jamais un résultat venu d'une source automatique. Dès qu'un fournisseur est branché, il devient inutile.
