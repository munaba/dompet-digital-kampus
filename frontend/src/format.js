// Helper tampilan yang dipakai banyak halaman.
export const rupiah = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
export const tanggal = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
