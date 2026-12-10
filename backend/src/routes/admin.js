// Endpoint admin. Semua sudah dilindungi requireAuth + requireRole('ADMIN') di app.js.
const { Router } = require("express");
const { z } = require("zod");
const prisma = require("../db");
const wallet = require("../services/wallet");
const { readIdempotencyKey } = require("../idempotency");

const router = Router();

const topupSchema = z.object({
  toEmail: z.string().email("format email penerima tidak valid"),
  amount: z
    .number()
    .int("harus bilangan bulat")
    .positive("harus lebih dari 0")
    .max(10_000_000, "maksimal Rp10.000.000"),
  note: z.string().max(100, "maksimal 100 karakter").optional(),
});

const transactionsQuerySchema = z.object({
  type: z.enum(["TOPUP", "TRANSFER"]).optional(),
});

// GET /api/admin/users  (SUDAH JADI, contoh pola endpoint)
router.get("/users", async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, balance: true },
    orderBy: { id: "asc" },
  });
  res.json(users);
});

// POST /api/admin/topup  body: { toEmail, amount, note? }, header: Idempotency-Key
router.post("/topup", async (req, res) => {
  const idempotencyKey = readIdempotencyKey(req);
  const body = topupSchema.parse(req.body);
  const result = await wallet.topUp({
    ...body,
    idempotencyKey,
  });
  res.status(result.replayed ? 200 : 201).json(result);
});

// GET /api/admin/transactions  -> semua transaksi, terbaru dulu
router.get("/transactions", async (req, res) => {
  const { type } = transactionsQuerySchema.parse(req.query);
  const transactions = await prisma.transaction.findMany({
    where: type ? { type } : {},
    include: {
      fromUser: { select: { name: true } },
      toUser: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 200,
  });
  res.json(transactions);
});

module.exports = router;
