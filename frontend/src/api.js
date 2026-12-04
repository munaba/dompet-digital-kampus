// Satu-satunya tempat frontend memanggil backend.
// Error dari backend ({ error: "pesan" }) dilempar sebagai Error(pesan),
// jadi halaman cukup menampilkan err.message.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export async function api(path, { method = 'GET', body, headers } = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers, // mis. { 'Idempotency-Key': crypto.randomUUID() }
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Tidak bisa terhubung ke server');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    localStorage.clear();
    window.location.href = '/login';
  }
  if (!res.ok) throw new Error(data.error || `Request gagal (${res.status})`);
  return data;
}
