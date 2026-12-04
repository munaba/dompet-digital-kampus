# 02. Backend

Tugasmu: 4 endpoint yang masih `501 Belum dibuat`, plus memperbarui Swagger.

## Konsep singkat (baca dulu)

Sebuah endpoint di Express:

```js
router.get('/', async (req, res) => {
  // req.user.id  -> id pengguna yang login (sudah diisi middleware)
  // req.body     -> isi JSON yang dikirim frontend
  const data = await prisma.user.findUnique({ where: { id: req.user.id } }); // query database
  res.json(data);                                                           // kirim jawaban
});
```

Aturan di project ini:
- **Error**: `throw new HttpError(404, 'Pesan untuk pengguna')`. Jangan `res.status(...).json(...)` manual untuk error.
- **Validasi input**: pakai `zod` (lihat `transferSchema` di `routes/wallet.js`). Kalau tidak valid, otomatis 400.
- **Proteksi role** sudah diatur di `app.js`: semua route di `routes/admin.js` khusus ADMIN, semua di `routes/wallet.js` khusus USER. Kamu tidak perlu cek role lagi.
- Dokumentasi query Prisma: https://www.prisma.io/docs/orm/prisma-client/queries/crud

Cara mencoba endpoint: jalankan backend, buka http://localhost:3000/api/docs, klik **Authorize**, tempel token dari `POST /auth/login`, lalu klik **Try it out**.

## Tugas 1: Saldo, `GET /api/wallet`
File: `backend/src/routes/wallet.js`

Jawaban yang diharapkan: `{ "balance": 75000 }`

Langkah:
1. Cari user dengan `prisma.user.findUnique({ where: { id: req.user.id }, select: { balance: true } })`.
2. `res.json(...)` hasilnya.
3. Jangan lupa `const prisma = require('../db');` di atas file.

## Tugas 2: Riwayat, `GET /api/wallet/transactions`
File: `backend/src/routes/wallet.js`

Ambil transaksi di mana user adalah pengirim **atau** penerima, terbaru dulu:

```js
const txs = await prisma.transaction.findMany({
  where: { OR: [{ fromUserId: req.user.id }, { toUserId: req.user.id }] },
  include: { fromUser: { select: { name: true } }, toUser: { select: { name: true } } },
  orderBy: { createdAt: 'desc' },
  take: 50,
});
```

Lalu ubah setiap item supaya mudah ditampilkan frontend:

```js
res.json(txs.map((t) => {
  const direction = t.toUserId === req.user.id ? 'IN' : 'OUT';
  return {
    id: t.id,
    type: t.type,
    amount: t.amount,
    note: t.note,
    createdAt: t.createdAt,
    direction, // IN = uang masuk, OUT = uang keluar
    counterparty: direction === 'IN' ? (t.fromUser?.name ?? 'Top up admin') : t.toUser.name,
  };
}));
```

## Tugas 3: Top up, `POST /api/admin/topup`
File: `backend/src/services/wallet.js` (fungsi `topUp`) dan `backend/src/routes/admin.js`

Top up juga bisa terkirim dua kali, jadi **pakai Idempotency-Key** seperti transfer. Bedanya: tidak ada saldo yang dipotong.

Di `services/wallet.js`, ganti isi `topUp`:

```js
async function topUp({ toEmail, amount, note, idempotencyKey }) {
  try {
    const transaction = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { email: toEmail } });
      if (!user || user.role !== 'USER') throw new HttpError(404, 'Pengguna tidak ditemukan');
      const created = await tx.transaction.create({
        data: { type: 'TOPUP', amount, note, idempotencyKey, toUserId: user.id },
      });
      await tx.user.update({ where: { id: user.id }, data: { balance: { increment: amount } } });
      return created;
    });
    return { transaction, replayed: false };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const existing = await prisma.transaction.findUnique({ where: { idempotencyKey } });
      return { transaction: existing, replayed: true };
    }
    throw err;
  }
}
```

Di `routes/admin.js`, tiru endpoint `POST /transfer` di `routes/wallet.js`:
1. `readIdempotencyKey(req)`
2. Validasi body dengan zod: `toEmail`, `amount` (bilangan bulat > 0, maks. 10.000.000), `note` opsional.
3. Panggil `wallet.topUp(...)`.
4. `res.status(result.replayed ? 200 : 201).json(result)`

**Test yang wajib kamu tambahkan** di `backend/tests/topup.db.test.js` (contek pola dari `wallet.db.test.js`):
- top up 50000 berhasil, saldo bertambah
- top up dengan key sama dua kali, saldo bertambah sekali
- pengguna biasa memanggil `/api/admin/topup` ditolak 403

## Tugas 4: Semua transaksi, `GET /api/admin/transactions`
File: `backend/src/routes/admin.js`

```js
const txs = await prisma.transaction.findMany({
  include: { fromUser: { select: { name: true } }, toUser: { select: { name: true } } },
  orderBy: { createdAt: 'desc' },
  take: 200,
});
res.json(txs);
```

Bonus: filter `?type=TOPUP` atau `?type=TRANSFER` dengan `where: req.query.type ? { type: req.query.type } : {}` (validasi dulu nilainya).

## Tugas 5: Swagger
File: `backend/docs/openapi.json`. Endpoint-mu sudah tercantum dengan tanda "(TODO Role 2)". Setelah selesai, hapus tanda itu dan lengkapi contoh respons. Cek hasilnya di http://localhost:3000/api/docs.

## Selesai kalau
- [ ] 4 endpoint jalan di Swagger, tidak ada lagi `501`
- [ ] `npm test` hijau, termasuk test top up yang baru
- [ ] Input salah menghasilkan 400 dengan pesan jelas
