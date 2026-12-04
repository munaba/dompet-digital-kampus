import { useAuth } from '../auth.jsx';

export default function Home() {
  const { user } = useAuth();
  return (
    <>
      <h1>Halo, {user.name}</h1>
      <p>Selamat datang di Dompet Digital Kampus. Kamu login sebagai {user.role === 'ADMIN' ? 'admin' : 'pengguna'}. Pilih menu di atas.</p>
    </>
  );
}
