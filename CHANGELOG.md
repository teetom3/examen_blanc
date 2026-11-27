# Journal des évolutions

Toutes les modifications notables du projet sont consignées dans ce fichier.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

Catégories utilisées : **Ajouté**, **Modifié**, **Corrigé**, **Sécurité**, **Risque accepté**.

---

## [Non publié]

### Sécurité
- **Mise à jour des dépendances vulnérables du backend.** `npm audit` signalait 8 vulnérabilités (2 critiques, 5 hautes, 1 modérée), ce qui a fait échouer les premiers pipelines CI/CD sur `main` et `develop` (voir l'incident ci-dessous). Corrigé avec `npm audit fix` : uniquement des mises à jour mineures ou de correctif, compatibles avec le code existant. Après correction : **0 vulnérabilité**, les 10 tests passent.

  | Paquet | Avant | Après | Gravité | Risque |
  |---|---|---|---|---|
  | `mongoose` | 7.8.7 | 7.8.14 | **critique** | Injection NoSQL via `$nor`, pollution de prototype (`__proto__`), contournement de `sanitizeFilter` |
  | `proxy-addr` (via express) | 2.0.7 | 2.0.8 | **critique** | Usurpation d'adresse IP via les adresses IPv6 « IPv4-mapped » |
  | `express` | 4.21.2 | 4.22.3 | haute | Dépend des versions vulnérables de `body-parser`, `path-to-regexp` et `qs` |
  | `body-parser` (via express) | 1.20.3 | 1.20.9 | haute | Déni de service : limite de taille du corps de requête désactivée |
  | `path-to-regexp` (via express) | 0.1.12 | 0.1.13 | haute | Déni de service par expression régulière (ReDoS) sur les routes à paramètres |
  | `jws` (via jsonwebtoken) | 3.2.2 | 3.2.3 | haute | Vérification incorrecte de la signature HMAC des tokens JWT |
  | `ip-address` (via mongodb) | 10.0.1 | 10.7.6 | haute | XSS, SSRF, déni de service |
  | `qs` (via express) | 6.13.0 | 6.16.2 | modérée | Déni de service par épuisement mémoire |

- **Mise à jour des dépendances du frontend envoyées au navigateur** : `axios` 1.12.2 → 1.21.1, `react-router-dom` 6.30.1 → 6.30.6.
- **Audit de sécurité renforcé dans le pipeline** : seuil abaissé de `critical` à `high`, et ajout d'un audit pour le frontend. Désormais, le pipeline échoue dès qu'une dépendance de production présente une faille haute ou critique.

### Modifié
- `react-scripts` déplacé de `dependencies` vers `devDependencies` dans `frontend/package.json`. C'est l'outil qui compile l'application : son code n'est pas envoyé au navigateur. Ce déplacement permet à `npm audit --omit=dev` de n'auditer que le code réellement exécuté par les utilisateurs.

### Risque accepté
- **`react-router` 6.30.6, vulnérabilité modérée** (GHSA-wrjc-x8rr-h8h6, GHSA-337j-9hxr-rhxg) : redirection ouverte via une barre oblique inversée dans `<Link>` / `useNavigate`, et injection lors de l'hydratation SSR.
  - *Pourquoi ce n'est pas corrigé* : le correctif n'existe qu'en version 7, qui modifie l'API (migration du routage nécessaire).
  - *Pourquoi le risque est faible ici* : l'application ne fait pas de rendu côté serveur (SSR), et toutes les navigations utilisent des chemins écrits en dur (`/login`, `/register`, `/tasks`), jamais une URL fournie par l'utilisateur.
  - *Action prévue* : migrer vers React Router 7.
- **32 vulnérabilités dans les outils de compilation** (`react-scripts` et ses dépendances : webpack-dev-server, svgo, workbox…). Elles concernent uniquement le poste du développeur et le serveur de compilation, pas l'application en production. `react-scripts` (Create React App) n'est plus maintenu, ces failles ne seront donc jamais corrigées.
  - *Action prévue* : migrer le frontend vers Vite.

### Incident
- **2026-11-27 – Échec des pipelines CI/CD #1 (`main`) et #2 (`develop`).**
  - *Symptôme* : les deux pipelines échouent en 37 s, au job « Backend - install & test ».
  - *Cause* : l'étape `npm audit --omit=dev --audit-level=critical` détecte 2 vulnérabilités critiques (`mongoose`, `proxy-addr`) et renvoie le code 1. Les étapes suivantes (tests, build des images, déploiement) ne s'exécutent pas.
  - *Impact* : aucun. Le contrôle a fait son travail : il a empêché le déploiement d'une version vulnérable.
  - *Correction* : mise à jour des dépendances (voir la section Sécurité ci-dessus).

---

## [1.0.0] – 2026-11-27

### Ajouté
- **Conteneurisation (E24)** : `Dockerfile` pour le backend (Node 20 Alpine, utilisateur non-root) et pour le frontend (compilation, puis service par Nginx). `docker-compose.yml` pour le développement et `docker-compose.prod.yml` pour le serveur, avec MongoDB.
- **CI/CD (E24)** : pipeline GitHub Actions avec installation, audit, tests, build, push des images vers GitHub Container Registry, puis déploiement sur le VPS. La branche `develop` est déployée en préproduction, la branche `main` en production.
- **Tests** : 10 tests d'intégration de l'API (Jest + Supertest) : inscription, connexion, tâches, santé, métriques.
- **Journalisation (E25)** : Winston remplace les `console.log`. Logs JSON en production, fichiers avec rotation, journalisation de chaque requête HTTP avec sa durée.
- **Monitoring (E26)** : endpoint `/api/health`, métriques Prometheus sur `/metrics`, Prometheus avec 5 règles d'alerte, tableau de bord Grafana, Uptime Kuma.
- **Environnements** : préproduction (`preprod-todo.teetom.eu`) et production (`todo.teetom.eu`), avec des bases de données séparées.

### Modifié
- L'URL de l'API du frontend n'est plus codée en dur (`http://localhost:5000/api`) : elle vaut `/api` par défaut et peut être configurée au build via `REACT_APP_API_URL`.
- `backend/server.js` exporte l'application Express, pour pouvoir la tester sans démarrer le serveur.

### Sécurité
- Le fichier `.env` (contenant `JWT_SECRET`) est exclu du dépôt Git. Le secret est généré aléatoirement sur le serveur, avec une valeur différente par environnement.
- MongoDB, `/metrics`, Grafana, Prometheus et Uptime Kuma ne sont pas exposés sur Internet.
