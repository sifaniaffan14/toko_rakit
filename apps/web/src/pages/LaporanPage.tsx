import { useEffect, useState } from 'react';
import { api, Barang, rupiah } from '../api';

type BarangLaporan = Barang & { hargaBeli: number };

export default function LaporanPage() {
  const [data, setData] = useState<BarangLaporan[]>([]);
  useEffect(() => {
    api<BarangLaporan[]>('/barang').then(setData);
  }, []);

  const baris = data
    .map((b) => ({ ...b, nilai: b.stok * b.hargaBeli }))
    .sort((a, b) => b.nilai - a.nilai);
  const total = baris.reduce((n, b) => n + b.nilai, 0);

  function unduhCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ['SKU', 'Nama', 'Satuan', 'Stok', 'Stok minimum', 'Harga beli', 'Harga jual', 'Nilai persediaan'],
      ...baris.map((b) => [b.sku, b.nama, b.satuan?.nama ?? '', b.stok, b.stokMinimum, b.hargaBeli, b.hargaJual, b.nilai]),
    ];
    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-stok-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="head">
        <div>
          <h2>Laporan Stok</h2>
          <div className="sub">
            Nilai persediaan total <b>{rupiah(total)}</b> dari {baris.length} barang (dihitung dari harga beli).
          </div>
        </div>
        <button className="btn alt" onClick={unduhCsv} disabled={baris.length === 0}>
          Unduh CSV (Excel)
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Barang</th>
            <th>Stok</th>
            <th>Harga beli</th>
            <th>Harga jual</th>
            <th>Nilai persediaan</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.id}>
              <td>
                <b>{b.nama}</b>
                <div className="muted">{b.sku}</div>
              </td>
              <td className={b.stok <= b.stokMinimum ? 'low' : ''}>
                {b.stok} {b.satuan?.nama}
              </td>
              <td>{rupiah(b.hargaBeli)}</td>
              <td>{rupiah(b.hargaJual)}</td>
              <td>
                <b>{rupiah(b.nilai)}</b>
              </td>
            </tr>
          ))}
          {baris.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">
                Belum ada barang.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
