import { FormEvent, useEffect, useState } from 'react';
import { api, CustomField, TipeField } from '../api';
import ConfirmModal from './ConfirmModal';

const TIPE: { v: TipeField; label: string }[] = [
  { v: 'TEKS', label: 'Teks' },
  { v: 'ANGKA', label: 'Angka' },
  { v: 'TANGGAL', label: 'Tanggal' },
  { v: 'PILIHAN', label: 'Pilihan' },
];

export default function KolomPage() {
  const [fields, setFields] = useState<CustomField[]>([]);
  const [label, setLabel] = useState('');
  const [tipe, setTipe] = useState<TipeField>('TEKS');
  const [opsi, setOpsi] = useState('');
  const [wajib, setWajib] = useState(false);
  const [galat, setGalat] = useState('');
  const [hapusTarget, setHapusTarget] = useState<CustomField | null>(null);
  const [hapusGalat, setHapusGalat] = useState('');

  const muat = () => api<CustomField[]>('/custom-fields').then(setFields);
  useEffect(() => {
    muat();
  }, []);

  async function tambah(e: FormEvent) {
    e.preventDefault();
    setGalat('');
    try {
      await api('/custom-fields', {
        method: 'POST',
        body: {
          label,
          tipe,
          wajib,
          urutan: fields.length,
          ...(tipe === 'PILIHAN' ? { opsi: opsi.split(',').map((s) => s.trim()).filter(Boolean) } : {}),
        },
      });
      setLabel('');
      setOpsi('');
      setWajib(false);
      muat();
    } catch (err) {
      setGalat((err as Error).message);
    }
  }

  async function hapus() {
    if (!hapusTarget) return;
    try {
      await api(`/custom-fields/${hapusTarget.id}`, { method: 'DELETE' });
      setHapusTarget(null);
      setHapusGalat('');
      muat();
    } catch (err) {
      setHapusGalat((err as Error).message);
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <h2>Kolom Tambahan Barang</h2>
          <div className="sub">Tambah kolom sendiri tanpa coding. Kolom langsung muncul di form dan tabel barang.</div>
        </div>
      </div>
      <div className="split">
        <table>
          <thead>
            <tr>
              <th>Label</th>
              <th>Kode</th>
              <th>Tipe</th>
              <th>Wajib</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.id}>
                <td>
                  <b>{f.label}</b>
                  {f.opsi && <div className="muted">{f.opsi.join(', ')}</div>}
                </td>
                <td className="muted">{f.kode}</td>
                <td>
                  <span className="pill">{TIPE.find((t) => t.v === f.tipe)?.label}</span>
                </td>
                <td>{f.wajib ? 'Ya' : 'Tidak'}</td>
                <td className="aksi">
                  <button
                    onClick={() => {
                      setHapusTarget(f);
                      setHapusGalat('');
                    }}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {fields.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Belum ada kolom tambahan. Coba tambahkan “Warna” atau “Tanggal kedaluwarsa”.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <form className="panel" onSubmit={tambah}>
          <h3>Tambah kolom</h3>
          <label>Label</label>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="mis. Warna" required />
          <label>Tipe isian</label>
          <select value={tipe} onChange={(e) => setTipe(e.target.value as TipeField)}>
            {TIPE.map((t) => (
              <option key={t.v} value={t.v}>
                {t.label}
              </option>
            ))}
          </select>
          {tipe === 'PILIHAN' && (
            <>
              <label>Opsi (pisahkan dengan koma)</label>
              <input value={opsi} onChange={(e) => setOpsi(e.target.value)} placeholder="Merah, Biru, Hitam" required />
            </>
          )}
          <label className="cek">
            <input type="checkbox" checked={wajib} onChange={(e) => setWajib(e.target.checked)} /> Wajib diisi
          </label>
          {galat && <div className="galat">{galat}</div>}
          <button className="btn">Simpan kolom</button>
        </form>
      </div>

      {hapusTarget && (
        <ConfirmModal
          pesan={`Hapus kolom "${hapusTarget.label}"? Nilai yang sudah tersimpan tidak ikut terhapus.`}
          galat={hapusGalat}
          onYa={hapus}
          onBatal={() => setHapusTarget(null)}
        />
      )}
    </>
  );
}
