import { FormEvent, useEffect, useState } from 'react';
import { api, rupiah } from '../api';

interface Struk {
  judul: string;
  alamat: string;
  telepon: string;
  catatanBawah: string;
  tampilkanSku: boolean;
}

const CONTOH = [
  { nama: 'Beras Premium 5kg', sku: 'BRS-005', qty: 1, harga: 78000 },
  { nama: 'Minyak Goreng 2L', sku: 'MYK-002', qty: 2, harga: 38000 },
];

export default function StrukPage() {
  const [s, setS] = useState<Struk | null>(null);
  const [pesan, setPesan] = useState('');
  useEffect(() => {
    api<Struk>('/pengaturan/struk').then(setS);
  }, []);
  if (!s) return <div className="muted">Memuat…</div>;

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setS(await api<Struk>('/pengaturan/struk', { method: 'PUT', body: s }));
    setPesan('Template tersimpan');
    setTimeout(() => setPesan(''), 2000);
  }
  const total = CONTOH.reduce((n, i) => n + i.qty * i.harga, 0);

  return (
    <>
      <div className="head">
        <div>
          <h2>Template Struk</h2>
          <div className="sub">Atur isi struk yang dicetak. Pratinjau di kanan langsung berubah.</div>
        </div>
      </div>
      <div className="split">
        <form className="panel" onSubmit={simpan}>
          <label>Judul (nama toko di struk)</label>
          <input value={s.judul} maxLength={60} onChange={(e) => setS({ ...s, judul: e.target.value })} />
          <label>Alamat</label>
          <input value={s.alamat} maxLength={200} onChange={(e) => setS({ ...s, alamat: e.target.value })} />
          <label>Telepon / WhatsApp</label>
          <input value={s.telepon} maxLength={30} onChange={(e) => setS({ ...s, telepon: e.target.value })} />
          <label>Catatan di bawah struk</label>
          <input value={s.catatanBawah} maxLength={200} onChange={(e) => setS({ ...s, catatanBawah: e.target.value })} />
          <label className="cek">
            <input type="checkbox" checked={s.tampilkanSku} onChange={(e) => setS({ ...s, tampilkanSku: e.target.checked })} />
            Tampilkan SKU di setiap baris
          </label>
          <div className="row" style={{ alignItems: 'center' }}>
            <button className="btn">Simpan</button>
            {pesan && <span className="ok">{pesan}</span>}
          </div>
        </form>
        <div className="struk">
          <div className="c b">{s.judul || 'Nama toko'}</div>
          {s.alamat && <div className="c">{s.alamat}</div>}
          {s.telepon && <div className="c">{s.telepon}</div>}
          <div className="garis" />
          {CONTOH.map((i) => (
            <div key={i.sku}>
              <div>
                {i.nama}
                {s.tampilkanSku && <span> ({i.sku})</span>}
              </div>
              <div className="rr">
                <span>
                  {i.qty} x {rupiah(i.harga)}
                </span>
                <span>{rupiah(i.qty * i.harga)}</span>
              </div>
            </div>
          ))}
          <div className="garis" />
          <div className="rr b">
            <span>TOTAL</span>
            <span>{rupiah(total)}</span>
          </div>
          <div className="garis" />
          <div className="c">{s.catatanBawah}</div>
        </div>
      </div>
    </>
  );
}
