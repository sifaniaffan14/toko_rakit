// Pembungkus fetch ke backend. Token disimpan di localStorage.
// Saat dibungkus Capacitor nanti, ganti BASE_URL ke alamat server produksi.
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export type Role = 'PEMILIK' | 'ADMIN' | 'KASIR';
export type TipeField = 'TEKS' | 'ANGKA' | 'TANGGAL' | 'PILIHAN';

export interface Sesi {
  token: string;
  user: { id: string; nama: string; email: string; role: Role; tokoId: string; namaToko: string };
}
export interface CustomField {
  id: string;
  kode: string;
  label: string;
  tipe: TipeField;
  opsi: string[] | null;
  wajib: boolean;
  urutan: number;
}
export interface Barang {
  id: string;
  sku: string;
  nama: string;
  barcode: string | null;
  hargaJual: number;
  stok: number;
  stokMinimum: number;
  atribut: Record<string, string | number | null>;
  satuan: { nama: string } | null;
  kategori: { nama: string } | null;
}

export const sesi = {
  get(): Sesi | null {
    const s = localStorage.getItem('sesi');
    return s ? JSON.parse(s) : null;
  },
  set(s: Sesi) {
    localStorage.setItem('sesi', JSON.stringify(s));
  },
  clear() {
    localStorage.removeItem('sesi');
  },
};

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const s = sesi.get();
  const res = await fetch(BASE_URL + path, {
    method: opts.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(s ? { Authorization: `Bearer ${s.token}` } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && s) {
    sesi.clear();
    location.href = '/login';
  }
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(msg ?? `Gagal (${res.status})`);
  }
  return data as T;
}

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');

export interface Modul {
  kode: string;
  nama: string;
  deskripsi: string;
  hargaBulanan: number;
  menu?: { path: string; label: string };
  siap: boolean;
  aktif: boolean;
}
export interface Mutasi {
  id: string;
  jenis: 'MASUK' | 'KELUAR' | 'PENYESUAIAN';
  qty: number;
  stokSetelah: number;
  catatan: string | null;
  createdAt: string;
  barang: { nama: string; sku: string };
  user: { nama: string };
}
