// Contoh pola halaman (SUDAH JADI): ambil data -> tampilkan loading / error / tabel.
// Salin pola ini untuk halaman lain.
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/users').then(setUsers).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!users) return <p>Memuat...</p>;

  return (
    <>
      <h1>Daftar Pengguna</h1>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nama</th>
            <th>Email</th>
            <th>Role</th>
            <th>Saldo</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.role === 'USER' ? rupiah(u.balance) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
