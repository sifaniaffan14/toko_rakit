import { FormEvent, useEffect, useState } from 'react';
import { api, Role, sesi } from '../api';
import PasswordInput from './PasswordInput';

interface UserToko {
  id: string;
  nama: string;
  email: string;
  role: Role;
}
const AKSES: Record<Role, string> = {
  PEMILIK: 'Semua menu + pengaturan',
  ADMIN: 'Kelola barang & stok',
  KASIR: 'Lihat barang, catat stok',
};

export default function UsersPage() {
  const saya = sesi.get()!.user.id;
  const [data, setData] = useState<UserToko[]>([]);
  const [f, setF] = useState({ nama: '', email: '', password: '', role: 'KASIR' as 'ADMIN' | 'KASIR' });
  const [galat, setGalat] = useState('');
  const muat = () => api<UserToko[]>('/users').then(setData);
  useEffect(() => {
    muat();
  }, []);

  async function tambah(e: FormEvent) {
    e.preventDefault();
    setGalat('');
    try {
      await api('/users', { method: 'POST', body: f });
      setF({ nama: '', email: '', password: '', role: 'KASIR' });
      muat();
    } catch (err) {
      setGalat((err as Error).message);
    }
  }
  async function hapus(u: UserToko) {
    if (!confirm(`Hapus akun ${u.nama}?`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' });
      muat();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <h2>User & Akses</h2>
          <div className="sub">Buat akun untuk admin gudang dan kasir. Mereka login dengan email dan password masing-masing.</div>
        </div>
      </div>
      <div className="split">
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Role</th>
              <th>Akses</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>{u.nama}</b>
                  <div className="muted">{u.email}</div>
                </td>
                <td>
                  <span className="pill">{u.role}</span>
                </td>
                <td className="muted">{AKSES[u.role]}</td>
                <td className="aksi">{u.id !== saya && <button onClick={() => hapus(u)}>Hapus</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <form className="panel" onSubmit={tambah}>
          <h3>Tambah user</h3>
          <label>Nama</label>
          <input value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required />
          <label>Email</label>
          <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
          <label>Password (min. 8 karakter)</label>
          <PasswordInput minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
          <label>Role</label>
          <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as 'ADMIN' | 'KASIR' })}>
            <option value="KASIR">Kasir</option>
            <option value="ADMIN">Admin</option>
          </select>
          {galat && <div className="galat">{galat}</div>}
          <button className="btn">Simpan user</button>
        </form>
      </div>
    </>
  );
}
