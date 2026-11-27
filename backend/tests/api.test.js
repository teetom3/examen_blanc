/**
 * Tests d'intégration de l'API (auth + tâches).
 * Nécessitent une base MongoDB accessible via MONGO_URI (service "mongo" dans la CI).
 */
const mongoose = require('mongoose');
const request = require('supertest');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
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

const user = { username: 'alice', password: 'motdepasse123' };
let token;

describe('Auth', () => {
  test('inscription : renvoie un token', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('inscription : refuse un nom déjà utilisé', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(400);
  });

  test('inscription : refuse les champs vides', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: '', password: '' });
    expect(res.status).toBe(400);
  });

  test('connexion : mauvais mot de passe refusé', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: user.username, password: 'faux' });
    expect(res.status).toBe(400);
  });

  test('connexion : identifiants valides renvoient un token', async () => {
    const res = await request(app).post('/api/auth/login').send(user);
    expect(res.status).toBe(200);
    token = res.body.token;
    expect(token).toBeDefined();
  });
});

describe('Tâches', () => {
  test('accès refusé sans token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  test('création puis lecture d\'une tâche', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .set('x-auth-token', token)
      .send({ title: 'Ma tâche', description: 'test' });
    expect(created.status).toBe(200);
    expect(created.body.title).toBe('Ma tâche');

    const list = await request(app).get('/api/tasks').set('x-auth-token', token);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  test('suppression d\'une tâche', async () => {
    const list = await request(app).get('/api/tasks').set('x-auth-token', token);
    const id = list.body[0]._id;

    const res = await request(app).delete(`/api/tasks/${id}`).set('x-auth-token', token);
    expect(res.status).toBe(200);

    const after = await request(app).get('/api/tasks').set('x-auth-token', token);
    expect(after.body).toHaveLength(0);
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
