import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupiah, sesi } from '../api';
import { useModul } from '../modul';

interface Ringkasan {
  jumlahBarang: number;
  nilaiPersediaan: number;
  stokMenipis: number;
  mutasiHariIni: number;
  perluRestock: { id: string; nama: string; stok: number; stokMinimum: number }[];
  grafik: { tanggal: string; masuk: number; keluar: number }[];
}

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function DashboardPage() {
  const s = sesi.get()!;
  const { aktif } = useModul();
  const [d, setD] = useState<Ringkasan | null>(null);
  useEffect(() => {
    api<Ringkasan>('/dashboard').then(setD);
  }, []);

  if (!d) return <div className="muted">Memuat…</div>;
  const maks = Math.max(1, ...d.grafik.flatMap((g) => [g.masuk, g.keluar]));
  const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <div className="head">
        <div>
          <h2>Dashboard</h2>
          <div className="sub">
            {s.user.namaToko} · {tanggal}
          </div>
        </div>
      </div>

      {/* Modul Notifikasi stok: banner hanya muncul jika modulnya aktif */}
      {aktif('notifikasi_stok') && d.stokMenipis > 0 && (
        <div className="banner">
          <b>{d.stokMenipis} barang</b> stoknya di bawah batas minimum. <Link to="/barang">Lihat barang</Link>
        </div>
      )}

      <div className="kpis">
        <div className="kpi">
          <span>Total barang</span>
          <b>{d.jumlahBarang}</b>
        </div>
        <div className="kpi">
          <span>Nilai persediaan (harga beli)</span>
          <b>{rupiah(d.nilaiPersediaan)}</b>
        </div>
        <div className="kpi">
          <span>Stok menipis</span>
          <b className={d.stokMenipis ? 'merah' : ''}>{d.stokMenipis}</b>
        </div>
        <div className="kpi">
          <span>Mutasi hari ini</span>
          <b>{d.mutasiHariIni}</b>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-head">
            <b>Stok masuk vs keluar (7 hari)</b>
            <span className="legend">
              <i className="masuk" /> Masuk <i className="keluar" /> Keluar
            </span>
          </div>
          <div className="chart">
            {d.grafik.map((g) => (
              <div key={g.tanggal} className="hari" title={`${g.tanggal}: masuk ${g.masuk}, keluar ${g.keluar}`}>
                <div className="bars">
                  <div className="bar masuk" style={{ height: `${(g.masuk / maks) * 100}%` }} />
                  <div className="bar keluar" style={{ height: `${(g.keluar / maks) * 100}%` }} />
                </div>
                <span>{HARI[new Date(g.tanggal + 'T00:00:00').getDay()]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <b>Perlu restock</b>
          </div>
          {d.perluRestock.length === 0 ? (
            <div className="muted">Semua stok aman.</div>
          ) : (
            <table className="mini">
              <tbody>
                {d.perluRestock.map((b) => (
                  <tr key={b.id}>
                    <td>{b.nama}</td>
                    <td className="low">
                      {b.stok} / min {b.stokMinimum}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
