import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, Sesi, sesi } from '../api';
import PasswordInput from './PasswordInput';

export default function LoginPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<'login' | 'daftar'>('login');
  const [form, setForm] = useState({ namaToko: '', jenisUsaha: 'Toko kelontong', nama: '', email: '', password: '' });
  const [galat, setGalat] = useState('');
  const [loading, setLoading] = useState(false);
  const ubah = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setGalat('');
    setLoading(true);
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const s = await api<Sesi>(`/auth/${mode}`, { method: 'POST', body });
      sesi.set(s);
      nav('/dashboard');
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <form className="panel" onSubmit={kirim}>
        <div className="logo big">
          Toko<span>Rakit</span>
        </div>
        <h2>{mode === 'login' ? 'Masuk' : 'Daftarkan toko'}</h2>
        {mode === 'daftar' && (
          <>
            <label>Nama toko</label>
            <input value={form.namaToko} onChange={ubah('namaToko')} required />
            <label>Jenis usaha</label>
            <select value={form.jenisUsaha} onChange={ubah('jenisUsaha')}>
              {['Toko kelontong', 'Apotek', 'Toko pakaian', 'Bengkel & sparepart', 'Toko bangunan', 'Lainnya'].map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
            <label>Nama kamu</label>
            <input value={form.nama} onChange={ubah('nama')} required />
          </>
        )}
        <label>Email</label>
        <input type="email" value={form.email} onChange={ubah('email')} required />
        <label>Password</label>
        <PasswordInput value={form.password} onChange={ubah('password')} minLength={mode === 'daftar' ? 8 : 1} required />
        {galat && <div className="galat">{galat}</div>}
        <button className="btn" disabled={loading}>
          {loading ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar gratis'}
        </button>
        <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'daftar' : 'login')}>
          {mode === 'login' ? 'Belum punya akun? Daftarkan toko' : 'Sudah punya akun? Masuk'}
        </button>
      </form>
    </div>
  );
}
