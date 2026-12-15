import { FormEvent, useEffect, useState } from 'react';
import { api, Barang, CustomField, rupiah, sesi } from '../api';
import FieldInput from './FieldInput';

type Satuan = { id: string; nama: string };
const kosong = { sku: '', nama: '', barcode: '', satuanId: '', hargaBeli: 0, hargaJual: 0, stokMinimum: 0, stokAwal: 0 };

export default function BarangPage() {
  const role = sesi.get()!.user.role;
  const bisaEdit = role !== 'KASIR';
  const [barang, setBarang] = useState<Barang[]>([]);
  const [fields, setFields] = useState<CustomField[]>([]);
  const [satuan, setSatuan] = useState<Satuan[]>([]);
  const [q, setQ] = useState('');
  const [menipis, setMenipis] = useState(false);
  const [form, setForm] = useState<typeof kosong | null>(null);
  const [atribut, setAtribut] = useState<Record<string, string | number | null>>({});
  const [galat, setGalat] = useState('');

  async function muat() {
    const params = new URLSearchParams({ q, ...(menipis ? { menipis: '1' } : {}) });
    setBarang(await api<Barang[]>(`/barang?${params}`));
  }
  useEffect(() => {
    api<CustomField[]>('/custom-fields').then(setFields);
    api<Satuan[]>('/satuan').then(setSatuan);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => muat().catch((e) => setGalat(e.message)), 250);
    return () => clearTimeout(t);
  }, [q, menipis]);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setGalat('');
    try {
      const { satuanId, barcode, ...rest } = form!;
      await api('/barang', {
        method: 'POST',
        body: { ...rest, satuanId: satuanId || undefined, barcode: barcode || undefined, atribut },
      });
      setForm(null);
      setAtribut({});
      muat();
    } catch (err) {
      setGalat((err as Error).message);
    }
  }

  async function mutasi(b: Barang, jenis: 'MASUK' | 'KELUAR') {
    const input = prompt(`Jumlah stok ${jenis === 'MASUK' ? 'masuk' : 'keluar'} untuk ${b.nama}:`);
    const qty = Number(input);
    if (!input || !Number.isInteger(qty) || qty <= 0) return;
    try {
      await api('/stok/mutasi', { method: 'POST', body: { barangId: b.id, jenis, qty } });
      muat();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const kolomTampil = fields.slice(0, 3);

  return (
    <>
      <div className="head">
        <div>
          <h2>Data Barang</h2>
          <div className="sub">{barang.length} barang</div>
        </div>
        {bisaEdit && (
          <button className="btn" onClick={() => setForm({ ...kosong })}>
            + Tambah barang
          </button>
        )}
      </div>

      <div className="toolbar">
        <input placeholder="Cari nama, SKU, atau barcode…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="cek">
          <input type="checkbox" checked={menipis} onChange={(e) => setMenipis(e.target.checked)} /> Stok menipis saja
        </label>
      </div>
      {galat && !form && <div className="galat">{galat}</div>}

      <table>
        <thead>
          <tr>
            <th>Barang</th>
            {kolomTampil.map((f) => (
              <th key={f.id}>{f.label}</th>
            ))}
            <th>Harga</th>
            <th>Stok</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {barang.map((b) => (
            <tr key={b.id}>
              <td>
                <b>{b.nama}</b>
                <div className="muted">{b.sku}</div>
              </td>
              {kolomTampil.map((f) => (
                <td key={f.id}>{b.atribut?.[f.kode] ?? '—'}</td>
              ))}
              <td>{rupiah(b.hargaJual)}</td>
              <td className={b.stok <= b.stokMinimum ? 'low' : ''}>
                {b.stok} {b.satuan?.nama}
              </td>
              <td className="aksi">
                <button onClick={() => mutasi(b, 'MASUK')}>+ Masuk</button>
                <button onClick={() => mutasi(b, 'KELUAR')}>− Keluar</button>
              </td>
            </tr>
          ))}
          {barang.length === 0 && (
            <tr>
              <td colSpan={kolomTampil.length + 4} className="muted">
                Belum ada barang.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form className="panel" onClick={(e) => e.stopPropagation()} onSubmit={simpan}>
            <h3>Tambah barang</h3>
            <label>SKU</label>
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
            <label>Nama barang</label>
            <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
            <div className="dua">
              <div>
                <label>Harga beli (Rp)</label>
                <input type="number" min={0} value={form.hargaBeli} onChange={(e) => setForm({ ...form, hargaBeli: +e.target.value })} />
              </div>
              <div>
                <label>Harga jual (Rp)</label>
                <input type="number" min={0} value={form.hargaJual} onChange={(e) => setForm({ ...form, hargaJual: +e.target.value })} />
              </div>
            </div>
            <div className="dua">
              <div>
                <label>Stok awal</label>
                <input type="number" min={0} value={form.stokAwal} onChange={(e) => setForm({ ...form, stokAwal: +e.target.value })} />
              </div>
              <div>
                <label>Satuan</label>
                <select value={form.satuanId} onChange={(e) => setForm({ ...form, satuanId: e.target.value })}>
                  <option value="">—</option>
                  {satuan.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="dua">
              <div>
                <label>Stok minimum</label>
                <input type="number" min={0} value={form.stokMinimum} onChange={(e) => setForm({ ...form, stokMinimum: +e.target.value })} />
              </div>
              <div>
                <label>Barcode</label>
                <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
              </div>
            </div>

            {fields.length > 0 && (
              <div className="kustom">
                <div className="t">KOLOM TAMBAHAN BUATAN TOKO</div>
                {fields.map((f) => (
                  <div key={f.id}>
                    <label>
                      {f.label}
                      {f.wajib && ' *'}
                    </label>
                    <FieldInput field={f} value={atribut[f.kode]} onChange={(v) => setAtribut({ ...atribut, [f.kode]: v })} />
                  </div>
                ))}
              </div>
            )}

            {galat && <div className="galat">{galat}</div>}
            <div className="row">
              <button className="btn">Simpan</button>
              <button type="button" className="btn alt" onClick={() => setForm(null)}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
