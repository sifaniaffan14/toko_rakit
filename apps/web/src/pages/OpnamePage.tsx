import { useEffect, useState } from 'react';
import { api, Barang } from '../api';

/** Halaman milik modul Stok Opname: input hitung fisik, sistem menyesuaikan stok. */
export default function OpnamePage() {
  const [barang, setBarang] = useState<Barang[]>([]);
  const [fisik, setFisik] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');
  const muat = () => api<Barang[]>('/barang').then(setBarang);
  useEffect(() => {
    muat();
  }, []);

  const berubah = barang.filter((b) => fisik[b.id] !== undefined && fisik[b.id] !== '' && Number(fisik[b.id]) !== b.stok);

  async function simpan() {
    setGalat('');
    try {
      const r = await api<{ disesuaikan: number }>('/stok/opname', {
        method: 'POST',
        body: { hasil: berubah.map((b) => ({ barangId: b.id, stokFisik: Number(fisik[b.id]) })) },
      });
      setPesan(`${r.disesuaikan} barang disesuaikan`);
      setFisik({});
      muat();
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <h2>Stok Opname</h2>
          <div className="sub">Isi hasil hitung fisik. Hanya barang yang berbeda dari sistem yang disesuaikan.</div>
        </div>
        <button className="btn" disabled={berubah.length === 0} onClick={simpan}>
          Sesuaikan {berubah.length || ''} barang
        </button>
      </div>
      {pesan && <div className="banner hijau">{pesan}</div>}
      {galat && <div className="galat">{galat}</div>}
      <table>
        <thead>
          <tr>
            <th>Barang</th>
            <th>Stok sistem</th>
            <th style={{ width: 160 }}>Stok fisik</th>
            <th>Selisih</th>
          </tr>
        </thead>
        <tbody>
          {barang.map((b) => {
            const v = fisik[b.id];
            const selisih = v === undefined || v === '' ? null : Number(v) - b.stok;
            return (
              <tr key={b.id}>
                <td>
                  <b>{b.nama}</b>
                  <div className="muted">{b.sku}</div>
                </td>
                <td>
                  {b.stok} {b.satuan?.nama}
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    value={v ?? ''}
                    placeholder={String(b.stok)}
                    onChange={(e) => setFisik({ ...fisik, [b.id]: e.target.value })}
                    style={{ margin: 0 }}
                  />
                </td>
                <td className={selisih ? (selisih < 0 ? 'low' : 'naik') : 'muted'}>
                  {selisih === null ? '—' : selisih > 0 ? `+${selisih}` : selisih}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
