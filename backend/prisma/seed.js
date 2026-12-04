// Seed: 1 admin, 2 pengguna biasa, 1 akun kantin, dan riwayat top up contoh.
// Aman dijalankan berkali-kali (pakai upsert).
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'password123'; // akun demo, dicantumkan di README

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const users = [
    { email: 'admin@demo.test', name: 'Admin Keuangan', role: 'ADMIN', topup: 0 },
    { email: 'user1@demo.test', name: 'Budi Mahasiswa', role: 'USER', topup: 100000 },
    { email: 'user2@demo.test', name: 'Sari Mahasiswa', role: 'USER', topup: 50000 },
    { email: 'kantin@demo.test', name: 'Kantin Kampus', role: 'USER', topup: 0 },
  ];

  for (const { topup, ...u } of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash, balance: topup },
    });
    if (topup > 0) {
      await prisma.transaction.upsert({
        where: { idempotencyKey: `seed-topup-${user.id}` },
        update: {},
        create: {
          type: 'TOPUP',
          amount: topup,
          note: 'Saldo awal (seed)',
          idempotencyKey: `seed-topup-${user.id}`,
          toUserId: user.id,
        },
      });
    }
  }
  console.log('Seed selesai');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
