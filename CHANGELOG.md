# Journal des évolutions

Toutes les modifications notables du projet sont consignées dans ce fichier.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

Catégories utilisées : **Ajouté**, **Modifié**, **Corrigé**, **Sécurité**, **Risque accepté**.

---

## [1.1.0] – 2026-11-27 – Correction des bugs (E27) et des failles de sécurité (E28)

Chaque correction est vérifiée par un test automatisé :
- **33 tests backend** (Jest + Supertest) ;
- **14 tests frontend** (React Testing Library) ;
- **12 vérifications de bout en bout** dans un vrai navigateur (Edge headless).

### Corrigé – Bugs (E27)

| # | Bug | Cause | Correction | Fichiers |
|---|---|---|---|---|
| B1 | Une tâche ajoutée n'apparaît qu'après avoir rechargé la page | La fonction `addTask` était vide | `setTasks(current => [task, ...current])` : la tâche s'affiche immédiatement | `pages/Tasks.js` |
| B2 | Aucun message en cas d'erreur (mauvais mot de passe, nom déjà pris, échec d'ajout…) | Les erreurs étaient seulement écrites dans la console | Affichage du message renvoyé par l'API dans un encadré rouge ; fonction `getErrorMessage` commune | `api.js`, `Login.js`, `Register.js`, `TaskForm.js`, `Tasks.js` |
| B3 | Une tâche avec un titre vide provoque une erreur 500 | Aucune validation : c'est Mongoose qui plantait | Backend : réponse 400 « Le titre de la tâche est obligatoire. » ; frontend : bouton désactivé tant que le titre est vide ou ne contient que des espaces | `routes/tasks.js`, `utils/validators.js`, `TaskForm.js` |
| B4 | Token expiré (au bout d'1 h) : la page des tâches plante sans explication | Promesse non gérée dans `Tasks.js` ; code HTTP `418 I'm a teapot` au lieu de `401` | Code `401` avec `code: TOKEN_EXPIRED` ; un intercepteur axios déconnecte et redirige vers `/login` avec « Votre session a expiré » | `middleware/auth.js`, `api.js`, `Login.js` |
| B5 | Impossible de marquer une tâche comme terminée | Aucun contrôle dans l'interface (l'API le permettait) | Case à cocher qui appelle `PUT /api/tasks/:id` ; la tâche est barrée | `Tasks.js`, `App.css` |
| B6 | Un identifiant de tâche invalide provoque une erreur 500 | `CastError` Mongoose non gérée | Vérification de l'identifiant, réponse 400 | `routes/tasks.js` |
| B7 | La page `/tasks` n'est pas protégée par le routeur ; `/` renvoie toujours vers `/login` même connecté | Redirection faite après le rendu, dans un `useEffect` | Composant `ProtectedRoute` ; `/login` et `/register` redirigent vers `/tasks` si on est déjà connecté ; route 404 | `App.js`, `components/ProtectedRoute.js` |
| B8 | Après l'inscription, il faut se reconnecter ; pas de confirmation du mot de passe | L'API ne renvoyait pas de token utilisé par le frontend | Connexion automatique (l'API renvoie `201` + token), champ de confirmation | `routes/auth.js`, `Register.js` |
| B9 | Navigation incohérente : « Mes tâches » visible sans être connecté, pas de lien d'inscription, `<header>` imbriqué dans un `<header>` | — | Liens adaptés à l'état de connexion, HTML valide | `Header.js`, `App.js` |
| B10 | Défilement horizontal de la page, année du pied de page écrite en dur (2025) | `width: 100vw` + `padding` sur `body` | Mise en page corrigée, année calculée | `App.css`, `Footer.js` |
| B11 | JSON mal formé → erreur 500 ; route d'API inconnue → page HTML | Pas de gestion de ces cas | Réponses JSON 400 / 413 / 404 | `server.js` |
| B12 | Code incompatible avec les versions récentes de Mongoose | `findByIdAndRemove` (supprimé dans Mongoose 8), options `useNewUrlParser` obsolètes | `deleteOne`, options supprimées | `routes/tasks.js`, `config/db.js` |
| B13 | Après un redémarrage du conteneur backend, l'API répond 502 jusqu'au redémarrage du frontend | Le Nginx du frontend lisait l'adresse IP du backend une seule fois, au démarrage. Bug découvert pendant les tests de monitoring | Résolution DNS dynamique (`resolver 127.0.0.11`), testée en recréant le backend : 200 au lieu de 502 | `frontend/nginx.conf` |
| B14 | Dans Grafana, les requêtes refusées (401) apparaissent sous la route `non_trouvee` | Le middleware d'authentification les rejette avant que la route soit identifiée | Le libellé utilise le chemin réel, avec les identifiants remplacés par `:id`. Seules les vraies 404 restent sous `non_trouvee` | `middleware/metrics.js` |

### Sécurité – Failles (E28)

| # | Faille | Gravité | Risque | Correction |
|---|---|---|---|---|
| S1 | **IDOR** (Insecure Direct Object Reference) sur `PUT` et `DELETE /api/tasks/:id` | **Critique** | N'importe quel utilisateur connecté pouvait modifier ou supprimer les tâches des autres en connaissant leur identifiant | La recherche filtre sur `{ _id, user: req.user.id }`. Une tâche d'un autre utilisateur renvoie 404, ce qui ne révèle même pas son existence. Test : Bob ne peut ni voir, ni modifier, ni supprimer la tâche d'Alice |
| S2 | **Injection NoSQL** | Haute | Un objet `{"$ne": null}` envoyé à la place d'une chaîne était passé tel quel à MongoDB (`findOne({ username: { $ne: null } })` renvoie le premier utilisateur). La connexion échouait seulement par chance (bcrypt plantait en erreur 500) | Vérification du type de chaque champ, et `mongoose.set('sanitizeFilter', true)` qui neutralise les opérateurs `$` |
| S3 | **Aucune validation des entrées** | Haute | Mot de passe d'1 caractère accepté, champs de taille illimitée, HTML dans les noms d'utilisateur | Nom : 3 à 30 caractères `[a-zA-Z0-9_.-]` ; mot de passe : 8 à 128 caractères ; titre : 200 caractères max ; description : 1000 max ; `isCompleted` booléen. Contraintes répétées dans les schémas Mongoose. Validation aussi côté client (confort) |
| S4 | **Force brute** sur la connexion | Haute | Nombre de tentatives illimité pour deviner un mot de passe | `express-rate-limit` : 10 échecs par IP et par 15 minutes, puis 429. Seuls les échecs sont comptés. `trust proxy` configuré pour lire la vraie IP derrière les 2 Nginx |
| S5 | **CORS ouvert à toutes les origines** (`cors()`) | Moyenne | N'importe quel site pouvait appeler l'API depuis le navigateur d'un utilisateur | Origines autorisées listées dans `CORS_ORIGIN`. En production, le frontend et l'API partagent le même domaine : aucune origine externe n'est autorisée |
| S6 | **Secret JWT faible** (`secretkey123`) et versionné dans le code | Haute | N'importe qui connaissant ce secret peut fabriquer un token valide pour n'importe quel utilisateur | `.env` exclu de Git ; secret aléatoire de 64 caractères généré sur le serveur (`openssl rand -hex 32`), différent par environnement ; le serveur refuse de démarrer en production si le secret fait moins de 32 caractères ; algorithme imposé (`HS256`) |
| S7 | **En-têtes de sécurité HTTP absents** | Moyenne | Clickjacking, détection du type de fichier, exposition de la technologie (`X-Powered-By: Express`, version de Nginx) | `helmet` sur l'API. Sur le Nginx du frontend : `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `server_tokens off` |
| S8 | **XSS** (Cross-Site Scripting) | Faible (analyse) | Test : `<script>alert('test')</script>` et `<img src=x onerror=alert(1)>` dans un titre de tâche. **Non exploitable** : React affiche `{task.title}` comme du texte et échappe le HTML (pas de `dangerouslySetInnerHTML` dans le code) | Défense en profondeur : CSP `script-src 'self'`, qui bloque tout script injecté même en cas de faille future. Le build n'utilise plus de script en ligne (`INLINE_RUNTIME_CHUNK=false`). Tests unitaire et navigateur : aucune balise injectée, aucune alerte |
| S9 | **Déni de service** par requêtes volumineuses | Faible | Corps de requête jusqu'à 100 ko par défaut | Limite de 10 ko sur l'API (413) et de 100 ko sur Nginx |
| S10 | **Fuite d'informations** | Faible | Le hash du mot de passe pouvait être sérialisé ; messages d'erreur techniques | `toJSON` du modèle `User` supprime le mot de passe ; messages génériques côté client, détail uniquement dans les logs |

### Risque accepté
- **Token JWT stocké dans `localStorage`** : il serait lisible par un script en cas de faille XSS. Le risque est réduit par la CSP et par l'échappement de React. Une alternative plus robuste serait un cookie `HttpOnly` + `SameSite=Strict`, qui demanderait de revoir l'authentification et d'ajouter une protection CSRF.
- **Limite de tentatives par IP et non par compte** : un attaquant disposant de nombreuses IP pourrait la contourner. Amélioration possible : verrouiller temporairement le compte après N échecs.

### Ajouté
- Composant `ProtectedRoute`, fonction `getErrorMessage`, module `utils/validators.js`.
- Tests frontend (React Testing Library) : formulaire, liste, validation de l'inscription, routes protégées, XSS.
- Commentaires JSDoc sur toutes les routes de l'API et tous les composants React (E29).
- Variables d'environnement `CORS_ORIGIN`, `TRUST_PROXY`, `AUTH_RATE_LIMIT_MAX`.

---

## [1.0.1] – 2026-11-27 – Dépendances vulnérables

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
