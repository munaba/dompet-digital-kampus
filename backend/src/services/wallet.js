// INTI KASUS KHUSUS. Pemilik: Role 1 (Lead + Backend inti).
// Penjelasan langkah demi langkah: docs/panduan/01-lead-backend-inti.md
const { Prisma } = require("@prisma/client");
const prisma = require("../db");
const { HttpError } = require("../errors");

/**
 * Kirim saldo dari satu pengguna ke pengguna lain.
 *
 * Dijamin:
 * 1. Request yang sama (Idempotency-Key sama) hanya memotong saldo SEKALI,
 *    walaupun terkirim dua kali bersamaan.
 * 2. Saldo tidak pernah minus.
 * 3. Kalau gagal di tengah jalan, semua dibatalkan (rollback): saldo pengirim utuh.
 *
 * @param hooks Hanya untuk test: hooks.afterDebit() dipanggil setelah saldo pengirim
 *              dipotong, untuk mensimulasikan error di tengah transfer.
 */
async function transfer(
  { fromUserId, toEmail, amount, note, idempotencyKey },
  hooks = {},
) {
  try {
    const transaction = await prisma.$transaction(async (tx) => {
      const receiver = await tx.user.findUnique({ where: { email: toEmail } });
      if (!receiver || receiver.role !== "USER")
        throw new HttpError(404, "Penerima tidak ditemukan");
      if (receiver.id === fromUserId)
        throw new HttpError(400, "Tidak bisa mengirim ke diri sendiri");

      // Langkah 1: "klaim" Idempotency-Key dengan mencatat transaksinya dulu.
      // Kalau key sudah pernah dipakai, kolom UNIQUE membuat baris ini gagal (P2002)
      // dan kita tidak pernah sampai ke pemotongan saldo.
      // Kalau ada request kembar yang sedang berjalan, request ini MENUNGGU sampai
      // request pertama selesai, baru ditolak.
      const created = await tx.transaction.create({
        data: {
          type: "TRANSFER",
          amount,
          note,
          idempotencyKey,
          fromUserId,
          toUserId: receiver.id,
        },
      });

      // Langkah 2: potong saldo pengirim HANYA jika saldonya cukup, dalam satu perintah UPDATE.
      // Postgres mengunci baris pengirim selama UPDATE, jadi dua transfer berbeda
      // yang bersamaan tidak bisa sama-sama lolos dan membuat saldo minus.
      const debit = await tx.user.updateMany({
        where: { id: fromUserId, balance: { gte: amount } },
        data: { balance: { decrement: amount } },
      });
      if (debit.count === 0) throw new HttpError(422, "Saldo tidak cukup");

      if (hooks.afterDebit) await hooks.afterDebit();

      // Langkah 3: tambah saldo penerima.
      await tx.user.update({
        where: { id: receiver.id },
        data: { balance: { increment: amount } },
      });

      return created;
    });
    return { transaction, replayed: false };
  } catch (err) {
    // Semua perubahan di dalam $transaction sudah di-rollback otomatis oleh database.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return replay({ fromUserId, amount, idempotencyKey });
    }
    throw err;
  }
}

// Key sudah dipakai: kembalikan hasil transaksi pertama, jangan potong saldo lagi.
async function replay({ fromUserId, amount, idempotencyKey }) {
  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey },
  });
  if (
    !existing ||
    existing.fromUserId !== fromUserId ||
    existing.amount !== amount
  ) {
    throw new HttpError(
      409,
      "Idempotency-Key sudah dipakai untuk request lain",
    );
  }
  return { transaction: existing, replayed: true };
}

// Top up oleh admin: mirip transfer, tapi tanpa memotong saldo siapa pun (fromUserId = null).
async function topUp({ toEmail, amount, note, idempotencyKey }) {
  try {
    const transaction = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { email: toEmail } });
      if (!user || user.role !== "USER")
        throw new HttpError(404, "Pengguna tidak ditemukan");
      const created = await tx.transaction.create({
        data: {
          type: "TOPUP",
          amount,
          note,
          idempotencyKey,
          toUserId: user.id,
        },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { balance: { increment: amount } },
      });
      return created;
    });
    return { transaction, replayed: false };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const [existing, target] = await Promise.all([
        prisma.transaction.findUnique({ where: { idempotencyKey } }),
        prisma.user.findUnique({
          where: { email: toEmail },
          select: { id: true },
        }),
      ]);
      if (
        !existing ||
        existing.type !== "TOPUP" ||
        existing.amount !== amount ||
        existing.toUserId !== target?.id
      ) {
        throw new HttpError(
          409,
          "Idempotency-Key sudah dipakai untuk request lain",
        );
      }
      return { transaction: existing, replayed: true };
    }
    throw err;
  }
}

module.exports = { transfer, topUp };
