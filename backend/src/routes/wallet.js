// Endpoint pengguna (role USER). Semua sudah dilindungi requireAuth + requireRole('USER') di app.js.
const { Router } = require('express');
const { z } = require('zod');
const wallet = require('../services/wallet');
const { readIdempotencyKey } = require('../idempotency');
const { HttpError } = require('../errors');

const router = Router();

const transferSchema = z.object({
  toEmail: z.string().email('format email penerima tidak valid'),
  amount: z.number().int('harus bilangan bulat').positive('harus lebih dari 0').max(10_000_000, 'maksimal Rp10.000.000'),
  note: z.string().max(100, 'maksimal 100 karakter').optional(),
});

// POST /api/wallet/transfer  (SUDAH JADI - Role 1)
// 201 = transfer baru berhasil, 200 = request ulang (saldo tidak dipotong lagi)
router.post('/transfer', async (req, res) => {
  const idempotencyKey = readIdempotencyKey(req);
  const body = transferSchema.parse(req.body);
  const result = await wallet.transfer({ ...body, fromUserId: req.user.id, idempotencyKey });
  res.status(result.replayed ? 200 : 201).json(result);
});

// GET /api/wallet  -> { balance }
// TODO(Role 2): lihat docs/panduan/02-backend.md bagian "Saldo"
router.get('/', async (req, res) => {
  throw new HttpError(501, 'Belum dibuat: GET /api/wallet');
});

// GET /api/wallet/transactions  -> riwayat transaksi milik pengguna (masuk dan keluar)
// TODO(Role 2): lihat docs/panduan/02-backend.md bagian "Riwayat"
router.get('/transactions', async (req, res) => {
  throw new HttpError(501, 'Belum dibuat: GET /api/wallet/transactions');
});

module.exports = router;
