// Test hak akses role. Tidak butuh database: middleware menolak sebelum query.
process.env.JWT_SECRET ||= 'test-secret';
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

const tokenFor = (role) => jwt.sign({ sub: 1, role }, process.env.JWT_SECRET);

describe('Proteksi endpoint admin', () => {
  test('tanpa token -> 401', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  test('token palsu -> 401', async () => {
    const res = await request(app).get('/api/admin/users').set('Authorization', 'Bearer bukan.token.valid');
    expect(res.status).toBe(401);
  });

  test('pengguna biasa -> 403', async () => {
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${tokenFor('USER')}`);
    expect(res.status).toBe(403);
  });
});

describe('Proteksi endpoint pengguna', () => {
  test('admin tidak bisa transfer -> 403', async () => {
    const res = await request(app).post('/api/wallet/transfer').set('Authorization', `Bearer ${tokenFor('ADMIN')}`);
    expect(res.status).toBe(403);
  });

  test('transfer tanpa Idempotency-Key -> 400', async () => {
    const res = await request(app)
      .post('/api/wallet/transfer')
      .set('Authorization', `Bearer ${tokenFor('USER')}`)
      .send({ toEmail: 'kantin@demo.test', amount: 1000 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Idempotency-Key/);
  });
});

describe('Validasi input login', () => {
  test('email tidak valid -> 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'bukan-email', password: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email/);
  });
});

describe('Validasi & proteksi ubah password', () => {
  test('tanpa token -> 401', async () => {
    const res = await request(app)
      .post('/api/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'passwordBaru123' });
    expect(res.status).toBe(401);
  });

  test('password baru kurang dari 6 karakter -> 400', async () => {
    const res = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${tokenFor('USER')}`)
      .send({ currentPassword: 'password123', newPassword: '123' });
    expect(res.status).toBe(400);
  });
});
