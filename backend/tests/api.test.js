/**
 * Tests d'intégration de l'API : authentification, tâches, sécurité, monitoring.
 * Nécessitent une base MongoDB accessible via MONGO_URI (service "mongo" dans la CI).
 */
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-de-plus-de-32-caracteres!!';
process.env.AUTH_RATE_LIMIT_MAX = '20';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/exam_practice_test';

const app = require('../server');

beforeAll(async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const alice = { username: 'alice', password: 'motdepasse123' };
const bob = { username: 'bob', password: 'autremotdepasse' };
let aliceToken;
let bobToken;
let aliceTaskId;

const asAlice = (req) => req.set('x-auth-token', aliceToken);
const asBob = (req) => req.set('x-auth-token', bobToken);

describe('Auth - inscription', () => {
  test('crée le compte et renvoie directement un token (connexion automatique)', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
  });

  test('refuse un nom déjà utilisé avec un message clair', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/déjà utilisé/);
  });

  test('refuse les champs vides', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: '', password: '' });
    expect(res.status).toBe(400);
  });

  test('refuse un mot de passe de moins de 8 caractères', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'charlie', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/8 caractères/);
  });

  test('refuse un nom contenant du HTML', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: '<script>alert(1)</script>', password: 'motdepasse123' });
    expect(res.status).toBe(400);
  });
});

describe('Auth - connexion', () => {
  test('mauvais mot de passe : 400 avec un message explicite', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'mauvais-mdp' });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/incorrect/);
  });

  test("injection NoSQL ({ $ne: null }) refusée", async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });

  test('identifiants valides : renvoie un token', async () => {
    const res = await request(app).post('/api/auth/login').send(alice);
    expect(res.status).toBe(200);
    aliceToken = res.body.token;
    expect(aliceToken).toBeDefined();

    const resBob = await request(app).post('/api/auth/register').send(bob);
    bobToken = resBob.body.token;
  });
});

describe('Authentification des requêtes', () => {
  test('sans token : 401', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  test('token invalide : 401 (et non plus 418)', async () => {
    const res = await request(app).get('/api/tasks').set('x-auth-token', 'nimporte-quoi');
    expect(res.status).toBe(401);
  });

  test('token expiré : 401 avec le code TOKEN_EXPIRED', async () => {
    const expired = jwt.sign({ user: { id: 'x' } }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/tasks').set('x-auth-token', expired);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });
});

describe('Tâches', () => {
  test('création : 201 et renvoie la tâche', async () => {
    const res = await asAlice(request(app).post('/api/tasks')).send({ title: '  Ma tâche  ' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Ma tâche');
    expect(res.body.isCompleted).toBe(false);
    aliceTaskId = res.body._id;
  });

  test('titre vide ou composé d\'espaces : 400 (au lieu de 500)', async () => {
    for (const title of ['', '   ', undefined]) {
      const res = await asAlice(request(app).post('/api/tasks')).send({ title });
      expect(res.status).toBe(400);
      expect(res.body.msg).toMatch(/titre/);
    }
  });

  test('titre de plus de 200 caractères : 400', async () => {
    const res = await asAlice(request(app).post('/api/tasks')).send({ title: 'a'.repeat(201) });
    expect(res.status).toBe(400);
  });

  test('le HTML est stocké tel quel (texte), sans être interprété', async () => {
    const xss = '<img src=x onerror=alert(1)>';
    const res = await asAlice(request(app).post('/api/tasks')).send({ title: xss });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe(xss);
    await asAlice(request(app).delete(`/api/tasks/${res.body._id}`));
  });

  test('marquer comme terminée sans effacer le titre', async () => {
    const res = await asAlice(request(app).put(`/api/tasks/${aliceTaskId}`)).send({ isCompleted: true });
    expect(res.status).toBe(200);
    expect(res.body.isCompleted).toBe(true);
    expect(res.body.title).toBe('Ma tâche');
  });

  test('isCompleted doit être un booléen', async () => {
    const res = await asAlice(request(app).put(`/api/tasks/${aliceTaskId}`)).send({ isCompleted: 'oui' });
    expect(res.status).toBe(400);
  });

  test('identifiant invalide : 400 (au lieu de 500)', async () => {
    const res = await asAlice(request(app).delete('/api/tasks/pas-un-id'));
    expect(res.status).toBe(400);
  });

  test('liste : uniquement les tâches de l\'utilisateur', async () => {
    const res = await asAlice(request(app).get('/api/tasks'));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe('Contrôle d\'accès (faille IDOR corrigée)', () => {
  test('Bob ne voit pas les tâches d\'Alice', async () => {
    const res = await asBob(request(app).get('/api/tasks'));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  test('Bob ne peut pas modifier la tâche d\'Alice : 404', async () => {
    const res = await asBob(request(app).put(`/api/tasks/${aliceTaskId}`)).send({ title: 'Piraté' });
    expect(res.status).toBe(404);
  });

  test('Bob ne peut pas supprimer la tâche d\'Alice : 404', async () => {
    const res = await asBob(request(app).delete(`/api/tasks/${aliceTaskId}`));
    expect(res.status).toBe(404);
  });

  test('la tâche d\'Alice est intacte', async () => {
    const res = await asAlice(request(app).get('/api/tasks'));
    expect(res.body[0].title).toBe('Ma tâche');
  });

  test('Alice peut supprimer sa propre tâche', async () => {
    const res = await asAlice(request(app).delete(`/api/tasks/${aliceTaskId}`));
    expect(res.status).toBe(200);
    const after = await asAlice(request(app).get('/api/tasks'));
    expect(after.body).toHaveLength(0);
  });
});

describe('Sécurité HTTP', () => {
  test('en-têtes de sécurité ajoutés par helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('CORS : une origine inconnue n\'est pas autorisée', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://site-malveillant.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('CORS : l\'origine du frontend de développement est autorisée', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:3000');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  test('JSON mal formé : 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"username": ');
    expect(res.status).toBe(400);
  });

  test('requête trop volumineuse : 413', async () => {
    const res = await asAlice(request(app).post('/api/tasks')).send({ title: 'x', description: 'a'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  test('route inconnue : 404', async () => {
    const res = await request(app).get('/api/nexiste-pas');
    expect(res.status).toBe(404);
  });
});

describe('Monitoring', () => {
  test('GET /api/health renvoie ok quand la base est connectée', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  test('GET /metrics expose les métriques Prometheus', async () => {
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_request_duration_seconds');
    expect(res.text).toMatch(/app_mongodb_connected{[^}]*} 1/);
  });
});

// En dernier : ce test épuise le quota de tentatives
describe('Limite de tentatives (force brute)', () => {
  test('après trop d\'échecs de connexion : 429', async () => {
    let last;
    for (let i = 0; i < 25; i++) {
      last = await request(app).post('/api/auth/login').send({ username: 'alice', password: `essai-${i}` });
      if (last.status === 429) break;
    }
    expect(last.status).toBe(429);
    expect(last.body.msg).toMatch(/Trop de tentatives/);
  });
});
