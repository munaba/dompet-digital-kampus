// BUKTI KASUS KHUSUS. Butuh database yang sudah di-migrate (lihat README).
// Test membuat pengguna sendiri, jadi tidak mengganggu data seed.
process.env.JWT_SECRET ||= 'test-secret';
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const app = require('../src/app');
const prisma = require('../src/db');
const wallet = require('../src/services/wallet');

let sender;
let receiver;
const tokenOf = (user) => jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET);
const balanceOf = async (user) => (await prisma.user.findUnique({ where: { id: user.id } })).balance;

const pay = (key, amount = 25000) =>
  request(app)
    .post('/api/wallet/transfer')
    .set('Authorization', `Bearer ${tokenOf(sender)}`)
    .set('Idempotency-Key', key)
    .send({ toEmail: receiver.email, amount, note: 'Makan siang' });

beforeEach(async () => {
  const run = randomUUID().slice(0, 8);
  const base = { passwordHash: 'x', role: 'USER' };
  sender = await prisma.user.create({ data: { ...base, email: `pengirim-${run}@test.local`, name: 'Pengirim', balance: 100000 } });
  receiver = await prisma.user.create({ data: { ...base, email: `kantin-${run}@test.local`, name: 'Kantin', balance: 0 } });
});

afterAll(() => prisma.$disconnect());

describe('Tombol Bayar tertekan dua kali', () => {
  test('dua request SAMA dikirim BERSAMAAN: saldo hanya terpotong sekali', async () => {
    const key = randomUUID();
    const [a, b] = await Promise.all([pay(key), pay(key)]);

    expect([a.status, b.status].sort()).toEqual([200, 201]); // satu baru, satu replay
    expect(a.body.transaction.id).toBe(b.body.transaction.id); // transaksi yang sama
    expect(await balanceOf(sender)).toBe(75000);
    expect(await balanceOf(receiver)).toBe(25000);
    expect(await prisma.transaction.count({ where: { idempotencyKey: key } })).toBe(1);
  });

  test('request sama dikirim ulang setelah yang pertama selesai: tetap sekali', async () => {
    const key = randomUUID();
    expect((await pay(key)).status).toBe(201);
    const retry = await pay(key);
    expect(retry.status).toBe(200);
    expect(retry.body.replayed).toBe(true);
    expect(await balanceOf(sender)).toBe(75000);
  });

  test('key sama tapi isi berbeda ditolak 409', async () => {
    const key = randomUUID();
    await pay(key, 25000);
    const res = await pay(key, 99000);
    expect(res.status).toBe(409);
    expect(await balanceOf(sender)).toBe(75000);
  });
});

describe('Saldo tidak boleh minus', () => {
  test('saldo kurang ditolak 422 dan saldo tidak berubah', async () => {
    const res = await pay(randomUUID(), 150000);
    expect(res.status).toBe(422);
    expect(res.body.error).toBe('Saldo tidak cukup');
    expect(await balanceOf(sender)).toBe(100000);
  });

  test('10 pembayaran BERBEDA bersamaan @20.000 dari saldo 100.000: tepat 5 berhasil', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => pay(randomUUID(), 20000)));
    const ok = results.filter((r) => r.status === 201).length;
    expect(ok).toBe(5);
    expect(results.filter((r) => r.status === 422).length).toBe(5);
    expect(await balanceOf(sender)).toBe(0);
    expect(await balanceOf(receiver)).toBe(100000);
  });
});

describe('Transfer gagal di tengah jalan', () => {
  test('error setelah saldo dipotong: semua di-rollback, saldo utuh', async () => {
    const key = randomUUID();
    const failMidway = {
      afterDebit: () => {
        throw new Error('Simulasi: server mati setelah saldo pengirim dipotong');
      },
    };

    await expect(
      wallet.transfer({ fromUserId: sender.id, toEmail: receiver.email, amount: 25000, idempotencyKey: key }, failMidway),
    ).rejects.toThrow('Simulasi');

    expect(await balanceOf(sender)).toBe(100000);
    expect(await balanceOf(receiver)).toBe(0);
    expect(await prisma.transaction.count({ where: { idempotencyKey: key } })).toBe(0);

    // Setelah gagal, pengguna boleh mencoba lagi dengan key yang sama dan berhasil.
    expect((await pay(key)).status).toBe(201);
    expect(await balanceOf(sender)).toBe(75000);
  });
});

describe('Saldo dan riwayat transaksi', () => {
  test('GET /api/wallet mengembalikan saldo pengguna', async () => {
    const before = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${tokenOf(sender)}`);
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ balance: 100000 });

    await pay(randomUUID(), 25000);

    const after = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${tokenOf(sender)}`);
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ balance: 75000 });
  });

  test('GET /api/wallet/transactions menampilkan top up dan transfer masuk/keluar terbaru dulu', async () => {
    const empty = await request(app)
      .get('/api/wallet/transactions')
      .set('Authorization', `Bearer ${tokenOf(sender)}`);
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);

    const topup = await prisma.transaction.create({
      data: {
        type: 'TOPUP',
        amount: 50000,
        note: 'Top up awal',
        idempotencyKey: randomUUID(),
        toUserId: sender.id,
      },
    });
    const transferRes = await pay(randomUUID(), 25000);
    expect(transferRes.status).toBe(201);

    const senderHistory = await request(app)
      .get('/api/wallet/transactions')
      .set('Authorization', `Bearer ${tokenOf(sender)}`);
    expect(senderHistory.status).toBe(200);
    expect(senderHistory.body).toHaveLength(2);
    expect(senderHistory.body[0]).toMatchObject({
      id: transferRes.body.transaction.id,
      type: 'TRANSFER',
      amount: 25000,
      note: 'Makan siang',
      direction: 'OUT',
      counterparty: 'Kantin',
    });
    expect(senderHistory.body[1]).toMatchObject({
      id: topup.id,
      type: 'TOPUP',
      amount: 50000,
      note: 'Top up awal',
      direction: 'IN',
      counterparty: 'Top up admin',
    });

    const receiverHistory = await request(app)
      .get('/api/wallet/transactions')
      .set('Authorization', `Bearer ${tokenOf(receiver)}`);
    expect(receiverHistory.status).toBe(200);
    expect(receiverHistory.body).toHaveLength(1);
    expect(receiverHistory.body[0]).toMatchObject({
      id: transferRes.body.transaction.id,
      type: 'TRANSFER',
      amount: 25000,
      note: 'Makan siang',
      direction: 'IN',
      counterparty: 'Pengirim',
    });
  });
});
