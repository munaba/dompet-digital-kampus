// Demo kasus khusus untuk video: kirim DUA request bayar yang SAMA secara bersamaan
// ke backend yang sedang jalan, lalu tampilkan saldo sebelum dan sesudah.
// Pakai: npm run demo:double-pay   (backend harus sudah jalan: npm run dev)
const { randomUUID } = require('crypto');

const API = process.env.API_URL || 'http://localhost:3000/api';

async function call(path, { token, key, body, method = 'GET' } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(key && { 'Idempotency-Key': key }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function balance(token) {
  const me = await call('/auth/me', { token });
  return me.body.balance;
}

(async () => {
  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'user1@demo.test', password: 'password123' },
  });
  if (login.status !== 200) throw new Error('Login gagal: ' + JSON.stringify(login.body));
  const token = login.body.token;

  const before = await balance(token);
  const key = randomUUID();
  console.log(`Saldo awal user1     : Rp${before}`);
  console.log(`Idempotency-Key      : ${key}`);
  console.log('Mengirim 2 request bayar Rp10000 ke kantin, BERSAMAAN, dengan key yang SAMA...\n');

  const pay = () =>
    call('/wallet/transfer', {
      method: 'POST',
      token,
      key,
      body: { toEmail: 'kantin@demo.test', amount: 10000, note: 'Demo klik dua kali' },
    });
  const results = await Promise.all([pay(), pay()]);
  results.forEach((r, i) =>
    console.log(`Request ${i + 1}: HTTP ${r.status}  transaksi #${r.body.transaction?.id ?? '-'}  replayed=${r.body.replayed ?? '-'}  ${r.body.error ?? ''}`),
  );

  const after = await balance(token);
  console.log(`\nSaldo akhir user1    : Rp${after}`);
  console.log(`Terpotong            : Rp${before - after} (seharusnya Rp10000, bukan Rp20000)`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
