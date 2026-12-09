// Endpoint pengguna (role USER). Semua sudah dilindungi requireAuth + requireRole('USER') di app.js.
const { Router } = require("express");
const { z } = require("zod");
const prisma = require("../db");
const wallet = require("../services/wallet");
const { readIdempotencyKey } = require("../idempotency");
const { HttpError } = require("../errors");

const router = Router();

const transferSchema = z.object({
  toEmail: z.string().email("format email penerima tidak valid"),
  amount: z
    .number()
    .int("harus bilangan bulat")
    .positive("harus lebih dari 0")
    .max(10_000_000, "maksimal Rp10.000.000"),
  note: z.string().max(100, "maksimal 100 karakter").optional(),
});

// POST /api/wallet/transfer  (SUDAH JADI - Role 1)
// 201 = transfer baru berhasil, 200 = request ulang (saldo tidak dipotong lagi)
router.post("/transfer", async (req, res) => {
  const idempotencyKey = readIdempotencyKey(req);
  const body = transferSchema.parse(req.body);
  const result = await wallet.transfer({
    ...body,
    fromUserId: req.user.id,
    idempotencyKey,
  });
  res.status(result.replayed ? 200 : 201).json(result);
});

// GET /api/wallet  -> { balance }
router.get("/", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { balance: true },
  });
  if (!user) throw new HttpError(404, "Pengguna tidak ditemukan");
  res.json({ balance: user.balance });
});

// GET /api/wallet/transactions  -> riwayat transaksi milik pengguna (masuk dan keluar)
router.get("/transactions", async (req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { OR: [{ fromUserId: req.user.id }, { toUserId: req.user.id }] },
    include: {
      fromUser: { select: { name: true } },
      toUser: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 50,
  });

  res.json(
    transactions.map((t) => {
      const direction = t.toUserId === req.user.id ? "IN" : "OUT";
      return {
        id: t.id,
        type: t.type,
        amount: t.amount,
        note: t.note,
        createdAt: t.createdAt,
        direction,
        counterparty:
          direction === "IN"
            ? (t.fromUser?.name ?? "Top up admin")
            : t.toUser.name,
      };
    }),
  );
});

module.exports = router;
