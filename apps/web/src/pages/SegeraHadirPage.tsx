/** Dipakai modul yang sudah ada di katalog tapi halamannya belum dibangun. */
export default function SegeraHadirPage({ judul }: { judul: string }) {
  return (
    <div className="kosong">
      <div className="ic besar">⚙</div>
      <h2>{judul}</h2>
      <p>Modul ini sudah aktif di toko kamu, tapi halamannya masih dalam pengembangan.</p>
      <p className="muted">
        Untuk developer: buat halaman di <code>apps/web/src/pages</code>, lalu ganti rute ini di <code>main.tsx</code>.
      </p>
    </div>
  );
}
