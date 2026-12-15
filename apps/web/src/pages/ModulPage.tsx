import { useEffect, useState } from 'react';
import { api, rupiah } from '../api';
import { useModul } from '../modul';

const IKON: Record<string, string> = {
  notifikasi_stok: '!',
  stok_opname: '✓',
  barcode_label: '||',
  kasir_pos: 'Rp',
  supplier: 'S',
  multi_gudang: 'G',
};

export default function ModulPage() {
  const { modul, muat } = useModul();
  const [proses, setProses] = useState<string | null>(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    muat().catch((e) => setGalat(e.message));
  }, [muat]);

  async function ubah(kode: string, aktif: boolean) {
    setProses(kode);
    setGalat('');
    try {
      await api(`/modul/${kode}`, { method: 'PATCH', body: { aktif } });
      await muat(); // sidebar ikut berubah
    } catch (e) {
      setGalat((e as Error).message);
    } finally {
      setProses(null);
    }
  }

  const total = (modul ?? []).filter((m) => m.aktif).reduce((n, m) => n + m.hargaBulanan, 0);

  return (
    <>
      <div className="head">
        <div>
          <h2>Modul</h2>
          <div className="sub">Aktifkan fitur yang toko kamu butuhkan. Matikan kapan saja, data tetap aman.</div>
        </div>
        <div className="tagihan">
          <span>Estimasi add-on / bulan</span>
          <b>{rupiah(total)}</b>
        </div>
      </div>
      {galat && <div className="galat">{galat}</div>}
      <div className="grid-modul">
        {(modul ?? []).map((m) => (
          <div key={m.kode} className={`mod ${m.aktif ? 'on' : ''}`}>
            <div className="mod-top">
              <div className="ic">{IKON[m.kode] ?? m.nama[0]}</div>
              {!m.siap && <span className="pill abu">Segera hadir</span>}
            </div>
            <h3>{m.nama}</h3>
            <p>{m.deskripsi}</p>
            <div className="mod-row">
              <span className="harga">{rupiah(m.hargaBulanan)}/bln</span>
              <button
                className={`tg ${m.aktif ? 'on' : ''}`}
                disabled={proses === m.kode}
                onClick={() => ubah(m.kode, !m.aktif)}
                aria-label={`${m.aktif ? 'Matikan' : 'Aktifkan'} ${m.nama}`}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
