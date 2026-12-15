// Skema database TokoRakit (MVP) — Drizzle ORM
// Setiap tabel milik toko punya kolom toko_id -> data antar toko terpisah (multi-tenant).
import { relations } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  primaryKey,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['PEMILIK', 'ADMIN', 'KASIR']);
export const tipeFieldEnum = pgEnum('tipe_field', ['TEKS', 'ANGKA', 'TANGGAL', 'PILIHAN']);
export const jenisMutasiEnum = pgEnum('jenis_mutasi', ['MASUK', 'KELUAR', 'PENYESUAIAN']);

export type Role = (typeof roleEnum.enumValues)[number];
export type TipeField = (typeof tipeFieldEnum.enumValues)[number];
export type JenisMutasi = (typeof jenisMutasiEnum.enumValues)[number];

const tokoRef = () =>
  uuid('toko_id')
    .notNull()
    .references(() => toko.id, { onDelete: 'cascade' });

export const toko = pgTable('toko', {
  id: uuid('id').primaryKey().defaultRandom(),
  nama: text('nama').notNull(),
  jenisUsaha: text('jenis_usaha'),
  paket: text('paket').notNull().default('gratis'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    nama: text('nama').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: roleEnum('role').notNull().default('KASIR'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('users_toko_idx').on(t.tokoId)],
);

export const kategori = pgTable(
  'kategori',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    nama: text('nama').notNull(),
    parentId: uuid('parent_id').references((): AnyPgColumn => kategori.id, { onDelete: 'set null' }),
  },
  (t) => [index('kategori_toko_idx').on(t.tokoId)],
);

export const satuan = pgTable(
  'satuan',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    nama: text('nama').notNull(),
  },
  (t) => [index('satuan_toko_idx').on(t.tokoId)],
);

export const barang = pgTable(
  'barang',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    sku: text('sku').notNull(),
    barcode: text('barcode'),
    nama: text('nama').notNull(),
    kategoriId: uuid('kategori_id').references(() => kategori.id, { onDelete: 'set null' }),
    satuanId: uuid('satuan_id').references(() => satuan.id, { onDelete: 'set null' }),
    hargaBeli: integer('harga_beli').notNull().default(0), // rupiah
    hargaJual: integer('harga_jual').notNull().default(0),
    stok: integer('stok').notNull().default(0), // cache; sumber kebenaran = mutasi_stok
    stokMinimum: integer('stok_minimum').notNull().default(0),
    // Nilai custom field, mis. {"warna":"Merah","exp_date":"2027-03-01"}
    atribut: jsonb('atribut').$type<Record<string, string | number | null>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('barang_toko_sku_uq').on(t.tokoId, t.sku),
    index('barang_toko_idx').on(t.tokoId),
    // Agar filter/pencarian berdasarkan custom field tetap cepat
    index('barang_atribut_gin').using('gin', t.atribut),
  ],
);

export const customFields = pgTable(
  'custom_fields',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    entitas: text('entitas').notNull().default('barang'),
    kode: text('kode').notNull(), // kunci di barang.atribut, mis. "warna"
    label: text('label').notNull(), // tampilan, mis. "Warna"
    tipe: tipeFieldEnum('tipe').notNull(),
    opsi: jsonb('opsi').$type<string[]>(), // untuk tipe PILIHAN
    wajib: boolean('wajib').notNull().default(false),
    urutan: integer('urutan').notNull().default(0),
  },
  (t) => [uniqueIndex('custom_fields_uq').on(t.tokoId, t.entitas, t.kode)],
);

export const mutasiStok = pgTable(
  'mutasi_stok',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokoId: tokoRef(),
    barangId: uuid('barang_id')
      .notNull()
      .references(() => barang.id, { onDelete: 'cascade' }),
    jenis: jenisMutasiEnum('jenis').notNull(),
    qty: integer('qty').notNull(), // MASUK/KELUAR: jumlah; PENYESUAIAN: stok hasil hitung fisik
    stokSetelah: integer('stok_setelah').notNull(),
    catatan: text('catatan'),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('mutasi_toko_barang_idx').on(t.tokoId, t.barangId)],
);

// Modul yang dipasang tiap toko. Katalog modulnya ada di kode (src/modul/katalog.ts).
export const tokoModul = pgTable(
  'toko_modul',
  {
    tokoId: tokoRef(),
    modulKode: text('modul_kode').notNull(),
    aktif: boolean('aktif').notNull().default(true),
    pengaturan: jsonb('pengaturan').$type<Record<string, unknown>>().notNull().default({}),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.tokoId, t.modulKode] })],
);

// Pengaturan bebas per toko, mis. kunci "struk" untuk template struk.
export const pengaturan = pgTable(
  'pengaturan',
  {
    tokoId: tokoRef(),
    kunci: text('kunci').notNull(),
    nilai: jsonb('nilai').$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [primaryKey({ columns: [t.tokoId, t.kunci] })],
);

// Relasi (untuk query dengan `with`)
export const barangRelations = relations(barang, ({ one }) => ({
  kategori: one(kategori, { fields: [barang.kategoriId], references: [kategori.id] }),
  satuan: one(satuan, { fields: [barang.satuanId], references: [satuan.id] }),
}));
export const mutasiRelations = relations(mutasiStok, ({ one }) => ({
  barang: one(barang, { fields: [mutasiStok.barangId], references: [barang.id] }),
  user: one(users, { fields: [mutasiStok.userId], references: [users.id] }),
}));

export type CustomField = typeof customFields.$inferSelect;
export type User = typeof users.$inferSelect;
