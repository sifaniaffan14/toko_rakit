/**
 * Katalog semua modul yang tersedia di TokoRakit.
 * Menambah modul baru = tambah satu entri di sini, lalu buat halaman/endpoint-nya
 * dan beri @ButuhModul('<kode>') pada endpoint khusus modul tersebut.
 */
export interface ModulKatalog {
  kode: string;
  nama: string;
  deskripsi: string;
  hargaBulanan: number; // rupiah
  /** Menu yang muncul di sidebar saat modul aktif */
  menu?: { path: string; label: string };
  /** false = belum dibangun; tetap bisa diaktifkan, halaman menampilkan "segera hadir" */
  siap: boolean;
}

export const KATALOG_MODUL: ModulKatalog[] = [
  {
    kode: 'notifikasi_stok',
    nama: 'Notifikasi stok minimum',
    deskripsi: 'Peringatan saat stok barang di bawah batas minimum.',
    hargaBulanan: 15000,
    siap: true,
  },
  {
    kode: 'stok_opname',
    nama: 'Stok opname',
    deskripsi: 'Hitung stok fisik dan sesuaikan stok sistem otomatis.',
    hargaBulanan: 20000,
    menu: { path: '/modul/stok-opname', label: 'Stok Opname' },
    siap: true,
  },
  {
    kode: 'barcode_label',
    nama: 'Barcode & label',
    deskripsi: 'Scan barcode via kamera HP dan cetak label harga.',
    hargaBulanan: 15000,
    menu: { path: '/modul/barcode', label: 'Barcode & Label' },
    siap: false,
  },
  {
    kode: 'kasir_pos',
    nama: 'Kasir (POS)',
    deskripsi: 'Transaksi penjualan, cetak struk, potong stok otomatis.',
    hargaBulanan: 39000,
    menu: { path: '/modul/kasir', label: 'Kasir' },
    siap: false,
  },
  {
    kode: 'supplier',
    nama: 'Supplier & pembelian',
    deskripsi: 'Data supplier, purchase order, dan penerimaan barang.',
    hargaBulanan: 25000,
    menu: { path: '/modul/supplier', label: 'Supplier' },
    siap: false,
  },
  {
    kode: 'multi_gudang',
    nama: 'Multi-gudang',
    deskripsi: 'Stok per cabang atau gudang dan transfer antar lokasi.',
    hargaBulanan: 35000,
    menu: { path: '/modul/gudang', label: 'Gudang' },
    siap: false,
  },
];

export const cariModul = (kode: string) => KATALOG_MODUL.find((m) => m.kode === kode);
