// Butuh database yang sudah di-migrate dan di-seed (lihat README).
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/db');

afterAll(() => prisma.$disconnect());

const login = (email, password = 'password123') =>
  request(app).post('/api/auth/login').send({ email, password });

describe('Login dengan akun seed', () => {
  test('admin bisa login dan membuka endpoint admin', async () => {
    const res = await login('admin@demo.test');
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');

    const users = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${res.body.token}`);
    expect(users.status).toBe(200);
  });

  test('pengguna biasa login berhasil tapi ditolak di endpoint admin', async () => {
    const res = await login('user1@demo.test');
    expect(res.status).toBe(200);

    const users = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${res.body.token}`);
    expect(users.status).toBe(403);
  });

  test('password salah -> 401', async () => {
    const res = await login('admin@demo.test', 'salah');
    expect(res.status).toBe(401);
  });
});

// TODO(tema): test kasus khusus di file terpisah, mis. tests/<kasus>.db.test.js
