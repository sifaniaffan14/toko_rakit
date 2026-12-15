import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, ilike, lte, or, SQL } from 'drizzle-orm';
import { UserAktif } from '../common/decorators';
import { CustomFieldsService } from '../custom-fields/custom-fields.service';
import { Db, InjectDb, isUniqueViolation } from '../db/db.module';
import { barang, kategori, mutasiStok } from '../db/schema';
import { BuatBarangDto, CariBarangDto, UbahBarangDto } from './barang.dto';

/**
 * Singkatan tanpa huruf hidup, mis. "Kemasan" -> "KMS".
 * Kalau konsonannya kurang dari `panjang`, diisi dari huruf asli (termasuk huruf hidup).
 */
function singkat(teks: string, panjang: number): string {
  const huruf = teks.toUpperCase().replace(/[^A-Z]/g, '');
  const konsonan = huruf.replace(/[AEIOU]/g, '');
  return (konsonan.length >= panjang ? konsonan : huruf).slice(0, panjang);
}

@Injectable()
export class BarangService {
  constructor(@InjectDb() private db: Db, private fields: CustomFieldsService) {}

  daftar(tokoId: string, f: CariBarangDto) {
    const syarat: (SQL | undefined)[] = [eq(barang.tokoId, tokoId)];
    if (f.kategoriId) syarat.push(eq(barang.kategoriId, f.kategoriId));
    if (f.menipis === '1') syarat.push(lte(barang.stok, barang.stokMinimum));
    if (f.q) {
      const pola = `%${f.q}%`;
      syarat.push(or(ilike(barang.nama, pola), ilike(barang.sku, pola), eq(barang.barcode, f.q)));
    }
    return this.db.query.barang.findMany({
      where: and(...syarat),
      with: { kategori: true, satuan: true },
      orderBy: [asc(barang.nama)],
      limit: 500,
    });
  }

  async detail(tokoId: string, id: string) {
    const b = await this.db.query.barang.findFirst({
      where: and(eq(barang.id, id), eq(barang.tokoId, tokoId)),
      with: { kategori: true, satuan: true },
    });
    if (!b) throw new NotFoundException('Barang tidak ditemukan');
    return b;
  }

  async buat(user: UserAktif, dto: BuatBarangDto) {
    const { stokAwal = 0, atribut, sku, ...rest } = dto;
    const atributValid = await this.fields.validasiAtribut(user.tokoId, atribut);
    const skuManual = sku?.trim();

    // SKU kosong -> dibuat dari singkatan kategori + nama barang + nomor acak,
    // mis. "KMS-MKN-482". Tidak pakai nomor urut supaya tidak perlu query count
    // terpisah; kalau acak kebetulan bentrok, coba lagi dengan nomor baru.
    let prefixOtomatis: string | null = null;
    if (!skuManual) {
      const namaKategori = dto.kategoriId
        ? (
            await this.db.query.kategori.findFirst({
              where: and(eq(kategori.id, dto.kategoriId), eq(kategori.tokoId, user.tokoId)),
            })
          )?.nama
        : undefined;
      prefixOtomatis = `${singkat(namaKategori ?? 'barang', 3)}-${singkat(dto.nama, 3)}-`;
    }

    const MAKS_PERCOBAAN = 5;
    for (let percobaan = 1; percobaan <= MAKS_PERCOBAAN; percobaan++) {
      const skuDipakai = skuManual || prefixOtomatis! + String(Math.floor(100 + Math.random() * 900));
      try {
        return await this.db.transaction(async (tx) => {
          const [b] = await tx
            .insert(barang)
            .values({ ...rest, sku: skuDipakai, tokoId: user.tokoId, atribut: atributValid, stok: stokAwal })
            .returning();
          if (stokAwal > 0) {
            // Stok awal juga dicatat sebagai mutasi supaya riwayat lengkap
            await tx.insert(mutasiStok).values({
              tokoId: user.tokoId,
              barangId: b.id,
              jenis: 'MASUK',
              qty: stokAwal,
              stokSetelah: stokAwal,
              catatan: 'Stok awal',
              userId: user.sub,
            });
          }
          return b;
        });
      } catch (e) {
        // SKU manual yang bentrok -> langsung lempar error ke user.
        // SKU otomatis yang bentrok -> coba lagi dengan nomor acak baru.
        if (skuManual || !isUniqueViolation(e) || percobaan === MAKS_PERCOBAAN) throw this.terjemahkanGalat(e);
      }
    }
    throw new ConflictException('Gagal membuat SKU otomatis, coba lagi');
  }

  async ubah(tokoId: string, id: string, dto: UbahBarangDto) {
    const lama = await this.detail(tokoId, id);
    const { atribut, ...rest } = dto;
    const atributBaru = atribut
      ? await this.fields.validasiAtribut(tokoId, { ...lama.atribut, ...atribut })
      : undefined;
    try {
      // Catatan: stok sengaja tidak bisa diubah di sini. Gunakan endpoint /stok/mutasi.
      const [b] = await this.db
        .update(barang)
        .set({ ...rest, ...(atributBaru ? { atribut: atributBaru } : {}) })
        .where(and(eq(barang.id, id), eq(barang.tokoId, tokoId)))
        .returning();
      return b;
    } catch (e) {
      throw this.terjemahkanGalat(e);
    }
  }

  async hapus(tokoId: string, id: string) {
    const res = await this.db
      .delete(barang)
      .where(and(eq(barang.id, id), eq(barang.tokoId, tokoId)))
      .returning({ id: barang.id });
    if (res.length === 0) throw new NotFoundException('Barang tidak ditemukan');
    return { ok: true };
  }

  private terjemahkanGalat(e: unknown) {
    return isUniqueViolation(e) ? new ConflictException('SKU sudah dipakai barang lain') : e;
  }
}
