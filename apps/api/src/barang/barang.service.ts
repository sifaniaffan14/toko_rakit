import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, ilike, lte, or, SQL } from 'drizzle-orm';
import { UserAktif } from '../common/decorators';
import { CustomFieldsService } from '../custom-fields/custom-fields.service';
import { Db, InjectDb, isUniqueViolation } from '../db/db.module';
import { barang, mutasiStok } from '../db/schema';
import { BuatBarangDto, CariBarangDto, UbahBarangDto } from './barang.dto';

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
    const { stokAwal = 0, atribut, ...rest } = dto;
    const atributValid = await this.fields.validasiAtribut(user.tokoId, atribut);
    try {
      return await this.db.transaction(async (tx) => {
        const [b] = await tx
          .insert(barang)
          .values({ ...rest, tokoId: user.tokoId, atribut: atributValid, stok: stokAwal })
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
      throw this.terjemahkanGalat(e);
    }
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
