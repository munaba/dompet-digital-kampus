// Test endpoint admin: POST /api/admin/topup dan GET /api/admin/transactions.
// Butuh database yang sudah di-migrate.
process.env.JWT_SECRET ||= "test-secret";
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");
const app = require("../src/app");
const prisma = require("../src/db");

let admin;
let targetUser;
let otherUser;

const tokenOf = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET);
const balanceOf = async (user) =>
  (await prisma.user.findUnique({ where: { id: user.id } })).balance;

const doTopup = (
  key,
  body = { toEmail: targetUser.email, amount: 50000, note: "Top up di admin" },
) =>
  request(app)
    .post("/api/admin/topup")
    .set("Authorization", `Bearer ${tokenOf(admin)}`)
    .set("Idempotency-Key", key)
    .send(body);

beforeEach(async () => {
  const run = randomUUID().slice(0, 8);
  const base = { passwordHash: "x" };
  admin = await prisma.user.create({
    data: {
      ...base,
      email: `admin-${run}@test.local`,
      name: "Admin Test",
      role: "ADMIN",
      balance: 0,
    },
  });
  targetUser = await prisma.user.create({
    data: {
      ...base,
      email: `user-${run}@test.local`,
      name: "Mahasiswa Test",
      role: "USER",
      balance: 10000,
    },
  });
  otherUser = await prisma.user.create({
    data: {
      ...base,
      email: `kantin-${run}@test.local`,
      name: "Kantin Test",
      role: "USER",
      balance: 0,
    },
  });
});

afterAll(() => prisma.$disconnect());

describe("POST /api/admin/topup", () => {
  test("top up 50000 berhasil, saldo bertambah", async () => {
    const res = await doTopup(randomUUID());
    expect(res.status).toBe(201);
    expect(res.body.replayed).toBe(false);
    expect(res.body.transaction).toMatchObject({
      type: "TOPUP",
      amount: 50000,
      note: "Top up di admin",
      fromUserId: null,
      toUserId: targetUser.id,
    });
    expect(await balanceOf(targetUser)).toBe(60000);
  });

  test("top up dengan key sama dua kali, saldo bertambah sekali", async () => {
    const key = randomUUID();
    const first = await doTopup(key);
    expect(first.status).toBe(201);
    expect(first.body.replayed).toBe(false);

    const second = await doTopup(key);
    expect(second.status).toBe(200);
    expect(second.body.replayed).toBe(true);
    expect(second.body.transaction.id).toBe(first.body.transaction.id);
    expect(await balanceOf(targetUser)).toBe(60000);
    expect(
      await prisma.transaction.count({ where: { idempotencyKey: key } }),
    ).toBe(1);
  });

  test("key sama tapi isi berbeda ditolak 409", async () => {
    const key = randomUUID();
    await doTopup(key, { toEmail: targetUser.email, amount: 50000 });
    const conflict = await doTopup(key, {
      toEmail: targetUser.email,
      amount: 75000,
    });
    expect(conflict.status).toBe(409);
    expect(await balanceOf(targetUser)).toBe(60000);
  });

  test("pengguna biasa memanggil /api/admin/topup ditolak 403", async () => {
    const res = await request(app)
      .post("/api/admin/topup")
      .set("Authorization", `Bearer ${tokenOf(targetUser)}`)
      .set("Idempotency-Key", randomUUID())
      .send({ toEmail: targetUser.email, amount: 50000 });
    expect(res.status).toBe(403);
    expect(await balanceOf(targetUser)).toBe(10000);
  });

  test("input tidak valid ditolak 400 dan pengguna tidak ditemukan ditolak 404", async () => {
    const badAmount = await doTopup(randomUUID(), {
      toEmail: targetUser.email,
      amount: -500,
    });
    expect(badAmount.status).toBe(400);

    const missingUser = await doTopup(randomUUID(), {
      toEmail: "tidakada@test.local",
      amount: 10000,
    });
    expect(missingUser.status).toBe(404);
  });
});

describe("GET /api/admin/transactions", () => {
  test("mengembalikan semua transaksi terbaru dulu dan mendukung filter ?type", async () => {
    const topupRes = await doTopup(randomUUID(), {
      toEmail: targetUser.email,
      amount: 50000,
      note: "Top up uji",
    });
    expect(topupRes.status).toBe(201);

    const transferRes = await request(app)
      .post("/api/wallet/transfer")
      .set("Authorization", `Bearer ${tokenOf(targetUser)}`)
      .set("Idempotency-Key", randomUUID())
      .send({ toEmail: otherUser.email, amount: 15000, note: "Bayar uji" });
    expect(transferRes.status).toBe(201);

    const allRes = await request(app)
      .get("/api/admin/transactions")
      .set("Authorization", `Bearer ${tokenOf(admin)}`);
    expect(allRes.status).toBe(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    const ids = allRes.body.map((t) => t.id);
    expect(ids.indexOf(transferRes.body.transaction.id)).toBeGreaterThanOrEqual(
      0,
    );
    expect(ids.indexOf(topupRes.body.transaction.id)).toBeGreaterThan(
      ids.indexOf(transferRes.body.transaction.id),
    );

    const transferItem = allRes.body.find(
      (t) => t.id === transferRes.body.transaction.id,
    );
    expect(transferItem).toMatchObject({
      type: "TRANSFER",
      amount: 15000,
      fromUser: { name: "Mahasiswa Test" },
      toUser: { name: "Kantin Test" },
    });

    const topupOnly = await request(app)
      .get("/api/admin/transactions?type=TOPUP")
      .set("Authorization", `Bearer ${tokenOf(admin)}`);
    expect(topupOnly.status).toBe(200);
    expect(topupOnly.body.every((t) => t.type === "TOPUP")).toBe(true);
    expect(
      topupOnly.body.some((t) => t.id === topupRes.body.transaction.id),
    ).toBe(true);

    const transferOnly = await request(app)
      .get("/api/admin/transactions?type=TRANSFER")
      .set("Authorization", `Bearer ${tokenOf(admin)}`);
    expect(transferOnly.status).toBe(200);
    expect(transferOnly.body.every((t) => t.type === "TRANSFER")).toBe(true);
    expect(
      transferOnly.body.some((t) => t.id === transferRes.body.transaction.id),
    ).toBe(true);
  });

  test("filter ?type tidak valid ditolak 400 dan pengguna biasa ditolak 403", async () => {
    const badFilter = await request(app)
      .get("/api/admin/transactions?type=INVALID")
      .set("Authorization", `Bearer ${tokenOf(admin)}`);
    expect(badFilter.status).toBe(400);

    const forbidden = await request(app)
      .get("/api/admin/transactions")
      .set("Authorization", `Bearer ${tokenOf(targetUser)}`);
    expect(forbidden.status).toBe(403);
  });
});
