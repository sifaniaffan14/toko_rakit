import { useEffect, useState } from 'react';
import { api, Mutasi } from '../api';

const LABEL = { MASUK: 'Masuk', KELUAR: 'Keluar', PENYESUAIAN: 'Penyesuaian' } as const;

export default function StokPage() {
  const [data, setData] = useState<Mutasi[]>([]);
  const [filter, setFilter] = useState<'' | Mutasi['jenis']>('');
  useEffect(() => {
    api<Mutasi[]>('/stok/mutasi').then(setData);
  }, []);
  const tampil = filter ? data.filter((m) => m.jenis === filter) : data;

  return (
    <>
      <div className="head">
        <div>
          <h2>Stok Masuk/Keluar</h2>
          <div className="sub">Riwayat semua perubahan stok. Catat stok masuk/keluar dari tombol di Data Barang.</div>
        </div>
      </div>
      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={{ maxWidth: 220, margin: 0 }}>
          <option value="">Semua jenis</option>
          <option value="MASUK">Masuk</option>
          <option value="KELUAR">Keluar</option>
          <option value="PENYESUAIAN">Penyesuaian</option>
        </select>
      </div>
      <table>
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Barang</th>
            <th>Jenis</th>
            <th>Jumlah</th>
            <th>Stok setelah</th>
            <th>Oleh</th>
            <th>Catatan</th>
          </tr>
        </thead>
        <tbody>
          {tampil.map((m) => (
            <tr key={m.id}>
              <td className="muted">{new Date(m.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              <td>
                <b>{m.barang.nama}</b>
                <div className="muted">{m.barang.sku}</div>
              </td>
              <td>
                <span className={`pill j-${m.jenis.toLowerCase()}`}>{LABEL[m.jenis]}</span>
              </td>
              <td>{m.jenis === 'KELUAR' ? `−${m.qty}` : m.jenis === 'MASUK' ? `+${m.qty}` : `= ${m.qty}`}</td>
              <td>{m.stokSetelah}</td>
              <td>{m.user.nama}</td>
              <td className="muted">{m.catatan ?? '—'}</td>
            </tr>
          ))}
          {tampil.length === 0 && (
            <tr>
              <td colSpan={7} className="muted">
                Belum ada riwayat stok.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
