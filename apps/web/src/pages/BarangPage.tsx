import { ChangeEvent, FormEvent, lazy, Suspense, useEffect, useState } from 'react';
import { api, Barang, CustomField, rupiah, sesi } from '../api';
import ConfirmModal from './ConfirmModal';
import FieldInput from './FieldInput';

// Lazy-load: @zxing/browser lumayan besar, jangan ikut bundle awal kalau user tidak pernah scan.
const ScanBarcodeModal = lazy(() => import('./ScanBarcodeModal'));

type Satuan = { id: string; nama: string };
type Kategori = { id: string; nama: string };
const kosong = {
  sku: '',
  nama: '',
  barcode: '',
  satuanId: '',
  kategoriId: '',
  hargaBeli: 0,
  hargaJual: 0,
  stokMinimum: 0,
  stokAwal: 0,
};

/**
 * input type="number" tidak otomatis membuang angka 0 di depan selagi diketik
 * (mis. "0" + "1" jadi "01"), dan karena hasil konversinya ke number kadang
 * sama dengan render sebelumnya, React tidak memaksa update tampilan DOM.
 * Makanya di sini nilai string dibersihkan dulu lalu dipaksa balik ke DOM.
 */
function bersihkanAngka(e: ChangeEvent<HTMLInputElement>): number {
  const bersih = e.target.value.replace(/^0+(?=\d)/, '');
  e.target.value = bersih;
  return bersih === '' ? 0 : +bersih;
}

/** Sama seperti bersihkanAngka, tapi untuk field yang menyimpan nilainya sebagai string. */
function bersihkanAngkaStr(e: ChangeEvent<HTMLInputElement>): string {
  const bersih = e.target.value.replace(/^0+(?=\d)/, '');
  e.target.value = bersih;
  return bersih;
}

const formatRibuan = (n: number) => n.toLocaleString('id-ID');

const PALET_AVATAR = ['#0f766e', '#f59e0b', '#2563eb', '#7c3aed', '#db2777', '#059669'];
function warnaAvatar(teks: string): string {
  let h = 0;
  for (let i = 0; i < teks.length; i++) h = (h * 31 + teks.charCodeAt(i)) >>> 0;
  return PALET_AVATAR[h % PALET_AVATAR.length];
}
function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/);
  return ((kata[0]?.[0] ?? '') + (kata[1]?.[0] ?? kata[0]?.[1] ?? '')).toUpperCase() || '?';
}

/** Untuk field harga: buang semua yang bukan digit, lalu paksa tampilan DOM ikut format titik ribuan. */
function bersihkanHarga(e: ChangeEvent<HTMLInputElement>): number {
  const digit = e.target.value.replace(/\D/g, '');
  const n = digit === '' ? 0 : +digit;
  e.target.value = formatRibuan(n);
  return n;
}

export default function BarangPage() {
  const role = sesi.get()!.user.role;
  const bisaEdit = role !== 'KASIR';
  const [barang, setBarang] = useState<Barang[]>([]);
  const [fields, setFields] = useState<CustomField[]>([]);
  const [satuan, setSatuan] = useState<Satuan[]>([]);
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [q, setQ] = useState('');
  const [menipis, setMenipis] = useState(false);
  const [form, setForm] = useState<typeof kosong | null>(null);
  const [atribut, setAtribut] = useState<Record<string, string | number | null>>({});
  const [galat, setGalat] = useState('');
  const [kategoriBaru, setKategoriBaru] = useState<{ nama: string; galat: string } | null>(null);
  const [editKategori, setEditKategori] = useState<(Kategori & { galat?: string }) | null>(null);
  const [konfirmHapusKategori, setKonfirmHapusKategori] = useState(false);
  const [mutasiModal, setMutasiModal] = useState<{ barang: Barang; jenis: 'MASUK' | 'KELUAR'; qty: string; galat: string } | null>(
    null,
  );
  const [scanOpen, setScanOpen] = useState(false);

  const KATEGORI_BARU = '__baru__';

  async function muat() {
    const params = new URLSearchParams({ q, ...(menipis ? { menipis: '1' } : {}) });
    setBarang(await api<Barang[]>(`/barang?${params}`));
  }
  useEffect(() => {
    api<CustomField[]>('/custom-fields').then(setFields);
    api<Satuan[]>('/satuan').then(setSatuan);
    api<Kategori[]>('/kategori').then(setKategori);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => muat().catch((e) => setGalat(e.message)), 250);
    return () => clearTimeout(t);
  }, [q, menipis]);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setGalat('');
    try {
      const { satuanId, kategoriId, barcode, ...rest } = form!;
      await api('/barang', {
        method: 'POST',
        body: {
          ...rest,
          satuanId: satuanId || undefined,
          kategoriId: kategoriId || undefined,
          barcode: barcode || undefined,
          atribut,
        },
      });
      setForm(null);
      setAtribut({});
      setKategoriBaru(null);
      muat();
    } catch (err) {
      setGalat((err as Error).message);
    }
  }

  async function simpanKategoriBaru() {
    const nama = kategoriBaru?.nama.trim();
    if (!nama) return;
    try {
      const k = await api<Kategori>('/kategori', { method: 'POST', body: { nama } });
      setKategori([...kategori, k]);
      setForm((f) => (f ? { ...f, kategoriId: k.id } : f));
      setKategoriBaru(null);
    } catch (err) {
      setKategoriBaru((kb) => (kb ? { ...kb, galat: (err as Error).message } : kb));
    }
  }

  async function simpanEditKategori() {
    if (!editKategori) return;
    const nama = editKategori.nama.trim();
    if (!nama) return;
    try {
      const k = await api<Kategori>(`/kategori/${editKategori.id}`, { method: 'PATCH', body: { nama } });
      setKategori(kategori.map((x) => (x.id === k.id ? k : x)));
      setEditKategori(null);
    } catch (err) {
      setEditKategori((ek) => (ek ? { ...ek, galat: (err as Error).message } : ek));
    }
  }

  async function hapusKategoriTerpilih() {
    if (!editKategori) return;
    try {
      await api(`/kategori/${editKategori.id}`, { method: 'DELETE' });
      setKategori(kategori.filter((x) => x.id !== editKategori.id));
      setForm((f) => (f && f.kategoriId === editKategori.id ? { ...f, kategoriId: '' } : f));
      setKonfirmHapusKategori(false);
      setEditKategori(null);
    } catch (err) {
      setKonfirmHapusKategori(false);
      setEditKategori((ek) => (ek ? { ...ek, galat: (err as Error).message } : ek));
    }
  }

  async function simpanMutasi() {
    if (!mutasiModal) return;
    const qty = Number(mutasiModal.qty);
    if (!Number.isInteger(qty) || qty <= 0) {
      setMutasiModal({ ...mutasiModal, galat: 'Jumlah harus angka bulat lebih dari 0' });
      return;
    }
    try {
      await api('/stok/mutasi', { method: 'POST', body: { barangId: mutasiModal.barang.id, jenis: mutasiModal.jenis, qty } });
      setMutasiModal(null);
      muat();
    } catch (err) {
      setMutasiModal({ ...mutasiModal, galat: (err as Error).message });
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
          <button
            className="btn"
            onClick={() => {
              setForm({ ...kosong });
              setKategoriBaru(null);
            }}
          >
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

      <table className="barang-tabel">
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
                <button onClick={() => setMutasiModal({ barang: b, jenis: 'MASUK', qty: '', galat: '' })}>+ Masuk</button>
                <button onClick={() => setMutasiModal({ barang: b, jenis: 'KELUAR', qty: '', galat: '' })}>− Keluar</button>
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

      <div className="barang-cards">
        {barang.map((b) => (
          <div key={b.id} className="barang-card">
            <div className="bc-top">
              <div className="avatar" style={{ background: warnaAvatar(b.nama) }}>
                {inisial(b.nama)}
              </div>
              <div className="bc-info">
                <b>{b.nama}</b>
                <div className="muted">
                  {b.sku}
                  {b.kategori ? ` · ${b.kategori.nama}` : ''}
                </div>
              </div>
              <div className="bc-stok">
                <div className={b.stok <= b.stokMinimum ? 'stok-badge low' : 'stok-badge'}>
                  {b.stok} {b.satuan?.nama}
                </div>
                <div className="muted">{rupiah(b.hargaJual)}</div>
              </div>
            </div>
            <div className="bc-aksi">
              <button className="btn alt sm" onClick={() => setMutasiModal({ barang: b, jenis: 'MASUK', qty: '', galat: '' })}>
                + Masuk
              </button>
              <button className="btn alt sm" onClick={() => setMutasiModal({ barang: b, jenis: 'KELUAR', qty: '', galat: '' })}>
                − Keluar
              </button>
            </div>
          </div>
        ))}
        {barang.length === 0 && <div className="muted">Belum ada barang.</div>}
      </div>

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form className="panel" onClick={(e) => e.stopPropagation()} onSubmit={simpan}>
            <h3>Tambah barang</h3>
            <label>SKU</label>
            <input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="Kosongkan untuk dibuat otomatis"
            />
            <label>Nama barang</label>
            <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
            <div className="dua">
              <div>
                <label>Harga beli (Rp)</label>
                <input type="number" min={0} value={form.hargaBeli} onChange={(e) => setForm({ ...form, hargaBeli: bersihkanAngka(e) })} />
              </div>
              <div>
                <label>Harga jual (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatRibuan(form.hargaJual)}
                  onChange={(e) => setForm({ ...form, hargaJual: bersihkanHarga(e) })}
                />
              </div>
            </div>
            <div className="dua">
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
              <div>
                <label>Barcode</label>
                <div className="row">
                  <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
                  <button type="button" className="btn alt" title="Scan pakai kamera" onClick={() => setScanOpen(true)}>
                    📷
                  </button>
                </div>
              </div>
            </div>
            <div className="dua">
              <div>
                <label>Kategori</label>
                <div className="row">
                  <select
                    value={form.kategoriId}
                    onChange={(e) => {
                      if (e.target.value === KATEGORI_BARU) setKategoriBaru({ nama: '', galat: '' });
                      else setForm({ ...form, kategoriId: e.target.value });
                    }}
                  >
                    <option value="">—</option>
                    {kategori.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama}
                      </option>
                    ))}
                    <option value={KATEGORI_BARU}>+ Kategori baru…</option>
                  </select>
                  <button
                    type="button"
                    className="btn alt"
                    disabled={!form.kategoriId}
                    title="Edit kategori"
                    onClick={() => {
                      const k = kategori.find((x) => x.id === form.kategoriId);
                      if (k) setEditKategori({ ...k });
                    }}
                  >
                    ✎
                  </button>
                </div>
              </div>
            </div>
            <div className="dua">
              <div>
                <label>Stok awal</label>
                <input type="number" min={0} value={form.stokAwal} onChange={(e) => setForm({ ...form, stokAwal: bersihkanAngka(e) })} />
              </div>
              <div>
                <label>Stok minimum</label>
                <input
                  type="number"
                  min={0}
                  value={form.stokMinimum}
                  onChange={(e) => setForm({ ...form, stokMinimum: bersihkanAngka(e) })}
                />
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
              <button
                type="button"
                className="btn alt"
                onClick={() => {
                  setForm(null);
                  setKategoriBaru(null);
                }}
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {kategoriBaru !== null && (
        <div className="modal" onClick={() => setKategoriBaru(null)}>
          <div className="panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <h3>Kategori baru</h3>
            <label>Nama kategori</label>
            <input
              autoFocus
              value={kategoriBaru.nama}
              onChange={(e) => setKategoriBaru({ ...kategoriBaru, nama: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  simpanKategoriBaru();
                }
              }}
            />
            {kategoriBaru.galat && <div className="galat">{kategoriBaru.galat}</div>}
            <div className="row">
              <button type="button" className="btn" onClick={simpanKategoriBaru}>
                Simpan
              </button>
              <button type="button" className="btn alt" onClick={() => setKategoriBaru(null)}>
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {editKategori && (
        <div className="modal" onClick={() => setEditKategori(null)}>
          <div className="panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <h3>Edit kategori</h3>
            <label>Nama kategori</label>
            <input
              autoFocus
              value={editKategori.nama}
              onChange={(e) => setEditKategori({ ...editKategori, nama: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  simpanEditKategori();
                }
              }}
            />
            {editKategori.galat && <div className="galat">{editKategori.galat}</div>}
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn alt"
                title="Hapus kategori"
                onClick={() => setKonfirmHapusKategori(true)}
                style={{ color: '#dc2626', borderColor: '#dc2626' }}
              >
                🗑 Hapus
              </button>
              <div className="row">
                <button type="button" className="btn" onClick={simpanEditKategori}>
                  Simpan
                </button>
                <button type="button" className="btn alt" onClick={() => setEditKategori(null)}>
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {konfirmHapusKategori && editKategori && (
        <ConfirmModal
          pesan={`Hapus kategori "${editKategori.nama}"? Barang yang memakainya akan jadi tanpa kategori.`}
          onYa={hapusKategoriTerpilih}
          onBatal={() => setKonfirmHapusKategori(false)}
        />
      )}

      {mutasiModal && (
        <div className="modal" onClick={() => setMutasiModal(null)}>
          <div className="panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <h3>
              Stok {mutasiModal.jenis === 'MASUK' ? 'masuk' : 'keluar'} — {mutasiModal.barang.nama}
            </h3>
            <label>Jumlah</label>
            <input
              autoFocus
              type="number"
              min={1}
              value={mutasiModal.qty}
              onChange={(e) => setMutasiModal({ ...mutasiModal, qty: bersihkanAngkaStr(e) })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  simpanMutasi();
                }
              }}
            />
            {mutasiModal.galat && <div className="galat">{mutasiModal.galat}</div>}
            <div className="row">
              <button type="button" className="btn" onClick={simpanMutasi}>
                Simpan
              </button>
              <button type="button" className="btn alt" onClick={() => setMutasiModal(null)}>
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {scanOpen && (
        <Suspense
          fallback={
            <div className="modal">
              <div className="panel">Memuat pemindai…</div>
            </div>
          }
        >
          <ScanBarcodeModal
            onHasil={(kode) => {
              setForm((f) => (f ? { ...f, barcode: kode } : f));
              setScanOpen(false);
            }}
            onBatal={() => setScanOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
