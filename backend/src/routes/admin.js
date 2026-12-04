// Endpoint admin. Semua sudah dilindungi requireAuth + requireRole('ADMIN') di app.js.
const { Router } = require('express');
const prisma = require('../db');
const { HttpError } = require('../errors');

const router = Router();

// GET /api/admin/users  (SUDAH JADI, contoh pola endpoint)
router.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, balance: true },
    orderBy: { id: 'asc' },
  });
  res.json(users);
});

// POST /api/admin/topup  body: { toEmail, amount, note? }, header: Idempotency-Key
// TODO(Role 2): lihat docs/panduan/02-backend.md bagian "Top up"
router.post('/topup', async (req, res) => {
  throw new HttpError(501, 'Belum dibuat: POST /api/admin/topup');
});

// GET /api/admin/transactions  -> semua transaksi, terbaru dulu
// TODO(Role 2): lihat docs/panduan/02-backend.md bagian "Semua transaksi"
router.get('/transactions', async (req, res) => {
  throw new HttpError(501, 'Belum dibuat: GET /api/admin/transactions');
});

module.exports = router;
