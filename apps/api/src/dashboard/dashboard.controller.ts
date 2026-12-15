import { Controller, Get, Module } from '@nestjs/common';
import { and, asc, eq, gte, lte, sql } from 'drizzle-orm';
import { CurrentUser, UserAktif } from '../common/decorators';
import { Db, InjectDb } from '../db/db.module';
import { barang, mutasiStok } from '../db/schema';

@Controller('dashboard')
export class DashboardController {
  constructor(@InjectDb() private db: Db) {}

  @Get()
  async ringkasan(@CurrentUser() u: UserAktif) {
    const t = u.tokoId;

    const [total] = await this.db
      .select({
        jumlahBarang: sql<number>`count(*)::int`,
        nilaiPersediaan: sql<number>`coalesce(sum(${barang.stok} * ${barang.hargaBeli}), 0)::bigint`,
        stokMenipis: sql<number>`count(*) filter (where ${barang.stok} <= ${barang.stokMinimum})::int`,
      })
      .from(barang)
      .where(eq(barang.tokoId, t));

    const awalHari = new Date();
    awalHari.setHours(0, 0, 0, 0);
    const [hariIni] = await this.db
      .select({ n: sql<number>`count(*)::int` })
      .from(mutasiStok)
      .where(and(eq(mutasiStok.tokoId, t), gte(mutasiStok.createdAt, awalHari)));

    const perluRestock = await this.db
      .select({ id: barang.id, nama: barang.nama, stok: barang.stok, stokMinimum: barang.stokMinimum })
      .from(barang)
      .where(and(eq(barang.tokoId, t), lte(barang.stok, barang.stokMinimum)))
      .orderBy(asc(barang.stok))
      .limit(5);

    // Stok masuk vs keluar 7 hari terakhir (per tanggal)
    const tujuhHari = new Date(awalHari);
    tujuhHari.setDate(tujuhHari.getDate() - 6);
    const harian = await this.db
      .select({
        tanggal: sql<string>`to_char(${mutasiStok.createdAt}, 'YYYY-MM-DD')`,
        masuk: sql<number>`coalesce(sum(${mutasiStok.qty}) filter (where ${mutasiStok.jenis} = 'MASUK'), 0)::int`,
        keluar: sql<number>`coalesce(sum(${mutasiStok.qty}) filter (where ${mutasiStok.jenis} = 'KELUAR'), 0)::int`,
      })
      .from(mutasiStok)
      .where(and(eq(mutasiStok.tokoId, t), gte(mutasiStok.createdAt, tujuhHari)))
      .groupBy(sql`1`);

    const peta = new Map(harian.map((h) => [h.tanggal, h]));
    const grafik = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(tujuhHari);
      d.setDate(d.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return { tanggal: key, masuk: peta.get(key)?.masuk ?? 0, keluar: peta.get(key)?.keluar ?? 0 };
    });

    return {
      jumlahBarang: total.jumlahBarang,
      nilaiPersediaan: Number(total.nilaiPersediaan),
      stokMenipis: total.stokMenipis,
      mutasiHariIni: hariIni.n,
      perluRestock,
      grafik,
    };
  }
}

@Module({ controllers: [DashboardController] })
export class DashboardModule {}
