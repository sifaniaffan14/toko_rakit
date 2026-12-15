# TokoRakit — starter project

Aplikasi stok toko yang bisa diatur sendiri oleh pemiliknya (kolom tambahan, nanti modul) tanpa coding.

**Stack:** NestJS (backend) · React + Vite (frontend) · PostgreSQL · Drizzle ORM · TypeScript di semua bagian.

## Yang sudah ada

- Daftar toko (otomatis membuat akun pemilik) dan login dengan JWT
- Multi-tenant: setiap query disaring `toko_id`, jadi toko A tidak bisa melihat data toko B
- Role `PEMILIK`, `ADMIN`, `KASIR` (`@Roles()` di controller)
- Data barang: tambah, ubah, hapus, cari, filter stok menipis
- **Kolom tambahan (custom field)**: pemilik membuat kolom sendiri (Teks/Angka/Tanggal/Pilihan, bisa wajib); form barang ikut berubah dan nilainya divalidasi di server
- Mutasi stok (masuk/keluar/penyesuaian) dalam transaksi dengan row lock, plus riwayat
- **Sistem modul (plug-n-play)**: pemilik mengaktifkan/mematikan modul di menu Modul; menu modul langsung muncul di sidebar, dan endpoint modul ditolak bila modulnya belum aktif
- Dashboard, riwayat Stok Masuk/Keluar, Laporan stok (unduh CSV), Template Struk dengan pratinjau, User & Akses (tambah admin/kasir)
- Modul yang sudah jalan: **Notifikasi stok minimum** (banner di dashboard) dan **Stok Opname**. Modul lain sudah ada di katalog dan bisa diaktifkan, halamannya masih "segera hadir"

## Menjalankan di komputer kamu

Yang dibutuhkan: Node.js 20+ dan Docker (atau PostgreSQL 16 yang terpasang langsung).

```bash
# 1. Install dependency (dari folder root)
npm install

# 2. Jalankan database
docker compose up -d

# 3. Siapkan env backend
cp apps/api/.env.example apps/api/.env
#    lalu ganti JWT_SECRET dengan string acak yang panjang

# 4. Buat tabel di database (jalankan lagi setiap ada migrasi baru setelah git pull)
npm run db:migrate

# 5. Jalankan backend & frontend (dua terminal)
npm run dev:api     # http://localhost:3000/api
npm run dev:web     # http://localhost:5173
```

Buka http://localhost:5173, klik **Daftarkan toko**, lalu coba menu **Kolom Tambahan** dan tambah barang.

## Struktur folder

```
tokorakit/
├── docker-compose.yml          # PostgreSQL untuk development
├── apps/
│   ├── api/                    # Backend NestJS
│   │   ├── drizzle/            # File migrasi SQL (hasil db:generate)
│   │   └── src/
│   │       ├── db/schema.ts    # ⭐ Semua tabel didefinisikan di sini
│   │       ├── auth/           # Daftar, login, guard JWT
│   │       ├── common/         # @Public, @Roles, @CurrentUser
│   │       ├── custom-fields/  # ⭐ Mesin kolom tambahan + validasi atribut
│   │       ├── barang/         # Data barang, satuan, kategori
│   │       └── stok/           # Mutasi stok (satu-satunya pintu ubah stok)
│   └── web/                    # Frontend React
│       └── src/
│           ├── api.ts          # Pembungkus fetch + tipe data
│           └── pages/          # Login, Data Barang, Kolom Tambahan
```

## Menambah modul baru

1. Tambah entri di `apps/api/src/modul/katalog.ts` (kode, nama, harga, menu sidebar)
2. Endpoint khusus modul diberi `@ButuhModul('<kode>')`, contohnya `POST /api/stok/opname`
3. Buat halamannya di `apps/web/src/pages/`, lalu pasang rute di `main.tsx` dengan `<HalamanModul kode="<kode>">`
4. Kalau modul butuh tabel sendiri, tambahkan di `schema.ts` lalu `npm run db:generate`

## Mengubah struktur database

1. Edit `apps/api/src/db/schema.ts`
2. `npm run db:generate` (membuat file migrasi baru di `apps/api/drizzle/`)
3. `npm run db:migrate` (menerapkan ke database)
4. Lihat isi database lewat browser: `npm run db:studio -w api`

## Endpoint API

| Method | Path | Akses |
| --- | --- | --- |
| POST | `/api/auth/daftar` | publik |
| POST | `/api/auth/login` | publik |
| GET | `/api/auth/saya` | login |
| GET/POST | `/api/custom-fields` | GET semua, POST pemilik |
| PATCH/DELETE | `/api/custom-fields/:id` | pemilik |
| GET | `/api/barang?q=&menipis=1` | login |
| POST/PATCH | `/api/barang`, `/api/barang/:id` | pemilik, admin |
| DELETE | `/api/barang/:id` | pemilik |
| GET | `/api/satuan`, `/api/kategori` | login |
| POST | `/api/stok/mutasi` | login |
| GET | `/api/stok/mutasi?barangId=` | login |
| POST | `/api/stok/opname` | login, modul `stok_opname` aktif |
| GET | `/api/modul` | login |
| PATCH | `/api/modul/:kode` | pemilik |
| GET | `/api/dashboard` | login |
| GET/POST/DELETE | `/api/users`, `/api/users/:id` | pemilik |
| GET/PUT | `/api/pengaturan/struk` | GET login, PUT pemilik |

Contoh body membuat barang:

```json
{
  "sku": "MYK-2",
  "nama": "Minyak Goreng 2L",
  "hargaJual": 38000,
  "stokAwal": 6,
  "stokMinimum": 10,
  "atribut": { "warna": "Merah", "tanggal_kedaluwarsa": "2027-08-12" }
}
```

## Langkah berikutnya (urutan yang disarankan)

1. **Import Excel**: pakai SheetJS di frontend, kirim baris ke endpoint batch
2. **Edit barang** di frontend
3. **Modul Barcode & label**, lalu **Kasir (POS)**
4. **PWA**: tambah `vite-plugin-pwa` agar bisa dipasang di layar utama HP
5. **Capacitor**: `npm i @capacitor/core @capacitor/cli @capacitor/android`, `npx cap init`, `npx cap add android`; set `VITE_API_URL` ke alamat server produksi
