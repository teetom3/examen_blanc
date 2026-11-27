
# Projet d'Entraînement : Application de Gestion de Tâches

Bienvenue sur le projet d'entraînement pour l'évaluation "Mise en production et maintenance applicative". Cette application est une simple "To-Do List" composée d'un frontend en React et d'un backend en Node.js/Express.

**Important** : Cette application a été intentionnellement conçue avec des bugs, des failles de sécurité et des mauvaises pratiques. Votre mission est de l'améliorer en suivant les consignes ci dessous et de faire la mise en production.

## 1. Installation et Lancement

Ce projet utilise Node.js et MongoDB. Assurez-vous qu'ils sont installés sur votre système.

### a. Backend

```bash
# Allez dans le dossier du backend
cd backend

# Installez les dépendances
npm install

# Lancez le serveur (il se connectera à MongoDB)
# Assurez-vous que votre service MongoDB est démarré
npm start
# Le serveur tournera sur http://localhost:5000
```

### b. Frontend

```bash
# Depuis un autre terminal, allez dans le dossier du frontend
cd frontend

# Installez les dépendances
npm install

# Lancez l'application React
npm start
# L'application s'ouvrira sur http://localhost:3000
```

---

## 2. Mission pour les Étudiants

Votre objectif est d'analyser, corriger et améliorer cette application pour la rendre prête pour une mise en production, en suivant les compétences de votre référentiel.

### ✓ E27 – Détection des bugs et mesures correctives

Le code contient plusieurs bugs fonctionnels et d'interface.

**Pistes de réflexion :**
- Testez l'application : créez un compte, connectez-vous, ajoutez, modifiez et supprimez des tâches.
- Que se passe-t-il si vous soumettez des formulaires vides ?
- La mise à jour de l'interface est-elle toujours immédiate après une action ?
- Le feedback utilisateur en cas d'erreur (ex: mauvais login) est-il suffisant ?
- Autres ....
- **Action :** Identifiez au moins 3 bugs, décrivez-les, et proposez une correction dans le code.

### ✓ E28 – Détection des failles de sécurité et mesures correctives

L'application présente plusieurs vulnérabilités.

**Pistes de réflexion :**
- **Validation des entrées** : Que se passe-t-il si vous entrez du code HTML ou JavaScript (`<script>alert('test')</script>`) dans les formulaires ? (Faille XSS)
- **Contrôle d'accès** : Un utilisateur peut-il voir ou modifier les données d'un autre utilisateur ? (Faille IDOR - Insecure Direct Object Reference). Regardez les routes `PUT` et `DELETE` dans `backend/routes/tasks.js`.
- **Gestion des secrets** : Le secret `JWT_SECRET` dans le fichier `.env` est-il robuste ? Comment devrait-il être géré en production ?
- **Dépendances** : Les dépendances du projet (`package.json`) sont-elles à jour ? Utilisez `npm audit` pour vérifier.
- **Configuration** : La configuration CORS dans `backend/server.js` est-elle trop permissive pour une production ?
- Autres ....
- **Action :** Identifiez au moins 2 failles de sécurité, expliquez le risque associé et corrigez-les.

### ✓ E29 – Génération de la documentation et journal des évolutions

Le code n'est pas documenté et il n'y a pas de suivi des changements.

**Pistes de réflexion :**
- **Documentation du code source** : Comment pourriez-vous documenter les fonctions, les routes de l'API et les composants React ? Des outils comme **JSDoc** (`/** ... */`) pour le backend JavaScript et les commentaires standards pour React peuvent être utilisés.
- **Journal des évolutions (Changelog)** : Vous allez apporter des modifications. Comment les tracer ? Créez un fichier `CHANGELOG.md` à la racine du projet et documentez-y chaque bug et faille de sécurité que vous corrigez.
- **Action :**
    1.  Documentez au moins une route de l'API backend et un composant React frontend en utilisant les commentaires de documentation (fournir des precisions sur ce que vous avez fait ..).
    2.  Créez et maintenez un `CHANGELOG.md`.

### ✓ E21 à E26 – Déploiement, CI/CD, Monitoring

Ces points concernent l'infrastructure et l'automatisation.

**Pistes de réflexion :**
- **Conteneurisation (E24)** : Comment mettriez-vous cette application (frontend et backend) dans des conteneurs Docker ? Créez un `Dockerfile` pour le backend et un autre pour le frontend. Créez un fichier `docker-compose.yml` pour orchestrer les deux services ainsi qu'une base de données MongoDB.
- **CI/CD (E24)** : Comment automatiser le déploiement ? Écrivez un petit script `deploy.sh` ou décrivez les étapes d'un pipeline (ex: GitHub Actions, GitLab CI) qui pourrait :
    1.  Installer les dépendances.
    2.  Lancer les tests (que vous pourriez écrire !).
    3.  Construire les images Docker.
    4.  Pousser les images vers un registre (Docker Hub, etc.).
- **Journalisation (Logging) (E25)** : Les `console.log` actuels sont-ils suffisants ? Proposez une solution de logging plus robuste (ex: Winston, Pino) pour le backend, qui pourrait logger dans des fichiers ou envoyer les logs vers un service centralisé.
- **Monitoring et Alertes (E26)** : Comment surveiller que votre application est en bonne santé ? Proposez des outils (ex: Prometheus, Grafana, Uptime Kuma) et définissez 2 ou 3 alertes pertinentes (ex: "API down", "Latence > 500ms", "Taux d'erreur > 5%" ...) - sinon vous pourrez utiliser et decrire le solutions proposer pour le service d'hebergement que vous avez choisi

- **Hébergement, DNS, Sécurité (E21, E22, E23)** : Décrivez une architecture cible sur un fournisseur cloud (ex: AWS, Azure, GCP, Scaleway...). Où hébergeriez-vous les conteneurs ? La base de données ? Comment configureriez-vous le nom de domaine et le certificat HTTPS ?

---

Bon courage !

---

## 3. Journalisation (Logging) – E25

Les `console.log` / `console.error` du backend ont été remplacés par **[Winston](https://github.com/winstonjs/winston)**, une bibliothèque de logging pour Node.js.

### Pourquoi les `console.log` ne suffisaient pas
- Pas de **niveau de gravité** : impossible de distinguer une erreur d'une simple information, ni de filtrer.
- Pas d'**horodatage** ni de **contexte** (route, utilisateur, durée…).
- Texte libre, **non structuré** : difficile à rechercher ou à exploiter par un outil de supervision.
- Rien n'est **conservé** : les messages disparaissent avec le terminal.

### Organisation du code

| Fichier | Rôle |
|---|---|
| `backend/config/logger.js` | Crée et configure le logger unique, importé partout dans l'application |
| `backend/middleware/requestLogger.js` | Middleware Express qui journalise chaque requête HTTP |
| `backend/config/db.js`, `backend/routes/*.js`, `backend/server.js` | Utilisent `logger.info(...)`, `logger.error(...)` à la place de `console.*` |

Utilisation dans le code :

```js
const logger = require('../config/logger');

logger.info('MongoDB connecté', { host: 'mongo', db: 'exam_practice_db' });
logger.error(err.message, { route: 'POST /api/tasks', userId: req.user.id, stack: err.stack });
```

Le premier argument est le message, le second un objet de **métadonnées** qui est ajouté au log.

### Niveaux de log

Du plus grave au plus détaillé : `error` → `warn` → `info` → `http` → `debug`.
Le logger affiche le niveau choisi **et tous ceux qui sont plus graves**. Le niveau se règle avec la variable d'environnement `LOG_LEVEL` :

- par défaut `debug` en développement (tout est affiché) ;
- par défaut `http` en production (tout sauf `debug`) ;
- en tests (`NODE_ENV=test`, positionné automatiquement par Jest), le logger est désactivé pour ne pas polluer la sortie.

Le middleware `requestLogger` choisit le niveau selon le code de réponse : `http` pour un succès, `warn` pour une erreur client (4xx), `error` pour une erreur serveur (5xx).

### Où vont les logs ? (les « transports »)

1. **Console (stdout)**
   - En développement : texte coloré et lisible, ex. `10:45:55 warn: GET /api/tasks 401 {"durationMs":5.1,...}`.
   - En production : **une ligne JSON par événement**. C'est la bonne pratique avec Docker : les logs sont récupérés par Docker et consultables avec
     ```bash
     docker compose logs -f backend
     ```
2. **Fichiers** dans `backend/logs/` (dans Docker : le volume `backend_logs`, monté sur `/app/logs`)
   - `error.log` : uniquement les erreurs ;
   - `combined.log` : tous les logs ;
   - **rotation** automatique : 5 fichiers de 5 Mo maximum chacun, les plus anciens sont supprimés. Le disque ne peut donc pas se remplir.

Exemple d'une ligne de log en production :

```json
{"durationMs":129.1,"ip":"203.0.113.42","level":"http","message":"POST /api/auth/login 200","method":"POST","service":"todo-backend","status":200,"timestamp":"2026-11-27T09:45:55.989Z","url":"/api/auth/login"}
```

Chaque requête est enregistrée avec sa méthode, son URL, son code de statut, sa **durée en millisecondes** et l'IP du client. L'IP est lue dans l'en-tête `X-Forwarded-For`, car l'application est derrière deux Nginx (celui du VPS puis celui du conteneur frontend).

### Consulter les logs sur le serveur

```bash
cd /opt/todo-app
docker compose -f docker-compose.prod.yml logs -f backend          # en direct
docker compose -f docker-compose.prod.yml logs backend | grep '"level":"error"'   # erreurs uniquement
docker compose -f docker-compose.prod.yml exec backend tail -n 50 logs/error.log  # fichier d'erreurs
```

### Aller plus loin : centralisation

Comme chaque log est un objet JSON, il peut être envoyé tel quel vers un outil centralisé (Grafana Loki, ELK, Datadog…) sans transformation. Il suffit d'ajouter un transport Winston, ou de faire lire la sortie Docker par un agent de collecte (Promtail, Fluent Bit). Les champs `status` et `durationMs` permettent ensuite de calculer le **taux d'erreur** et la **latence**, et de créer des alertes (voir E26).

---

## 4. Monitoring et alertes – E26

Trois outils complémentaires, lancés avec `docker-compose.monitoring.yml` :

| Outil | Rôle | Question à laquelle il répond |
|---|---|---|
| **Prometheus** | Collecte les métriques de l'API toutes les 15 s, les stocke 15 jours et évalue les règles d'alerte | « Comment se comporte l'application de l'intérieur ? » |
| **Grafana** | Affiche les métriques dans un tableau de bord | « Que se passe-t-il, en un coup d'œil ? » |
| **Uptime Kuma** | Interroge le site depuis l'extérieur toutes les minutes et envoie les notifications (e-mail, Discord, Telegram…) | « Les utilisateurs peuvent-ils accéder au site ? » |

```
                 Internet
                    │  HTTPS
          ┌─────────▼─────────┐        Uptime Kuma ──► https://todo.teetom.eu/api/health
          │   Nginx du VPS    │                        (notification si KO)
          └─────────┬─────────┘
                    │ 127.0.0.1:8081
          ┌─────────▼─────────┐
          │ frontend (Nginx)  │── /api ──► backend ──► MongoDB
          └───────────────────┘              ▲ GET /metrics (réseau Docker interne uniquement)
                                             │
                                  Prometheus ──► Grafana
```

### Ce que l'API expose

- **`GET /api/health`** (public) : `200 {"status":"ok","database":"up",...}` si l'API et MongoDB fonctionnent, `503` sinon. Utilisé par Uptime Kuma et par le healthcheck Docker du conteneur backend.
- **`GET /metrics`** (interne, non accessible depuis Internet) : métriques au format Prometheus, générées par la bibliothèque `prom-client` (`backend/middleware/metrics.js`) :
  - `http_request_duration_seconds` : durée de chaque requête, par méthode, route et code de statut. Permet de calculer le nombre de requêtes par seconde, la latence (p50/p95/p99) et le taux d'erreur ;
  - `app_mongodb_connected` : 1 si MongoDB est connecté, 0 sinon ;
  - métriques Node.js : mémoire, CPU, latence de l'event loop.

### Alertes définies (`monitoring/prometheus/alerts.yml`)

| Alerte | Condition | Durée | Gravité |
|---|---|---|---|
| **ApiDown** | Prometheus n'arrive plus à joindre le backend | 1 min | critique |
| **DatabaseDown** | MongoDB déconnecté | 1 min | critique |
| **HighLatency** | 95 % des requêtes mettent plus de 500 ms | 5 min | avertissement |
| **HighErrorRate** | Plus de 5 % de réponses 5xx | 5 min | avertissement |
| **HighMemoryUsage** | Backend > 300 Mo de RAM (fuite mémoire ?) | 10 min | avertissement |

La durée évite les fausses alertes : la condition doit rester vraie pendant tout ce temps.

Dans Uptime Kuma, on configure en plus :
- un moniteur **HTTP(s) - Mot-clé** sur `https://todo.teetom.eu/api/health` qui attend le mot `ok` (alerte si le site, l'API ou la base tombe) ;
- l'option **notification d'expiration du certificat** (alerte avant que le certificat HTTPS n'expire) ;
- le même moniteur pour la préprod.

### Tableau de bord Grafana

Le tableau de bord « Todo App - API » est créé automatiquement au démarrage (fichiers dans `monitoring/grafana/`) : état de l'API et de MongoDB, requêtes/s, taux d'erreur, latence p95, alertes actives, mémoire et CPU.

### Lancer et consulter

```bash
# en local
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

Les interfaces ne sont exposées que sur `127.0.0.1`. Sur le VPS, on y accède par un tunnel SSH, sans les ouvrir sur Internet :

```bash
ssh -L 3002:127.0.0.1:3002 -L 3003:127.0.0.1:3003 -L 9091:127.0.0.1:9091 root@72.61.162.72
```

Puis dans le navigateur : Grafana → http://localhost:3002 (utilisateur `admin`, mot de passe `GRAFANA_ADMIN_PASSWORD`), Uptime Kuma → http://localhost:3003, Prometheus → http://localhost:9091 (onglet *Alerts*).

---

## 5. Environnements : développement, préproduction, production

| | Développement | Préproduction | Production |
|---|---|---|---|
| Où | Poste du développeur | VPS, `/opt/todo-app-preprod` | VPS, `/opt/todo-app` |
| URL | http://localhost:3000 | https://preprod-todo.teetom.eu | https://todo.teetom.eu |
| Branche Git | branches de fonctionnalité | `develop` | `main` |
| Images Docker | construites en local | `:develop` + `:<sha>` | `:latest` + `:<sha>` |
| Base MongoDB | locale | conteneur dédié | conteneur dédié |
| Port local | – | 8082 | 8081 |
| Monitoring | – | Uptime Kuma | Prometheus + Grafana + Uptime Kuma |

La préproduction est une copie de la production, utilisée pour valider une version avant de la mettre en ligne. Les deux environnements utilisent le même `docker-compose.prod.yml`. Chaque dossier a son propre fichier `.env` (voir `.env.example`), avec un `COMPOSE_PROJECT_NAME` différent. Docker crée ainsi des conteneurs, un réseau et une **base de données séparés** : les tests en préprod ne touchent jamais aux données de production.

### Flux de travail

1. On développe sur une branche, puis on ouvre une pull request vers `develop` : la CI lance les tests.
2. Une fois fusionnée dans `develop`, la version est **déployée automatiquement en préprod**.
3. Après validation en préprod, on ouvre une pull request `develop` → `main`. Une fois fusionnée, la version est **déployée en production**.

Dans GitHub (*Settings → Environments → production*), on peut ajouter une **validation manuelle obligatoire** avant chaque déploiement en production.

---

## 6. Sécurité des dépendances (npm audit) – E28

Le pipeline CI/CD lance `npm audit --omit=dev --audit-level=high` sur le backend et sur le frontend. Si une dépendance utilisée en production présente une faille de gravité **haute** ou **critique**, le pipeline s'arrête : rien n'est construit ni déployé.

- `--omit=dev` : seules les dépendances de production sont auditées. Les outils de test et de compilation (Jest, `react-scripts`) ne sont pas exécutés en production.
- `--audit-level=high` : les failles faibles et modérées sont signalées dans le log, mais ne bloquent pas le pipeline.

Cette vérification a bloqué les premiers déploiements : `mongoose` et `proxy-addr` présentaient des failles critiques (injection NoSQL, usurpation d'IP). Elles ont été corrigées par des mises à jour mineures. Le détail de chaque vulnérabilité, des versions corrigées et des risques acceptés est dans le [CHANGELOG.md](CHANGELOG.md).

Vérifier en local :

```bash
cd backend  && npm audit --omit=dev
cd frontend && npm audit --omit=dev
```

Corriger :

```bash
npm audit fix      # mises à jour compatibles uniquement : à privilégier
npm install        # nécessaire si npm audit fix a été lancé avec --omit=dev (il supprime les dépendances de dev)
npm test           # toujours relancer les tests après une mise à jour
```

`npm audit fix --force` installe des versions majeures, qui peuvent casser l'application. Ne l'utiliser qu'en sachant ce qui change, et après avoir lu les notes de version.

---

## 7. Bugs et failles corrigés – E27 / E28

Le détail de chaque bug (B1 à B12) et de chaque faille (S1 à S10) est dans le [CHANGELOG.md](CHANGELOG.md), version 1.1.0 : cause, correction, fichiers modifiés. Les plus importants :

- **IDOR** : un utilisateur pouvait modifier ou supprimer les tâches des autres. Toutes les requêtes filtrent désormais sur le propriétaire.
- **Injection NoSQL**, **absence de validation**, **force brute**, **CORS ouvert**, **secret JWT faible**, **en-têtes de sécurité** : tous corrigés.
- **XSS** : analysé et non exploitable grâce à l'échappement de React. Une Content-Security-Policy a été ajoutée par précaution.
- **Bugs fonctionnels** : affichage immédiat des tâches, messages d'erreur, titre vide, session expirée, case « terminée », routes protégées.

### Lancer les tests

```bash
# Backend : 33 tests d'intégration (nécessite MongoDB, par ex. : docker run -d -p 27017:27017 mongo:7)
cd backend && npm test

# Frontend : 14 tests de composants
cd frontend && CI=true npm test
```

Les mêmes tests sont lancés automatiquement par le pipeline CI/CD à chaque push.
