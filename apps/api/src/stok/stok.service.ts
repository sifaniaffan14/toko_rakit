import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { UserAktif } from '../common/decorators';
import { Db, InjectDb } from '../db/db.module';
import { barang, JenisMutasi, mutasiStok } from '../db/schema';

@Injectable()
export class StokService {
  constructor(@InjectDb() private db: Db) {}

  /**
   * Satu-satunya pintu untuk mengubah stok.
   * Update stok dan pencatatan mutasi terjadi dalam satu transaksi,
   * sehingga riwayat dan angka stok tidak pernah selisih.
   */
  async catat(user: UserAktif, barangId: string, jenis: JenisMutasi, qty: number, catatan?: string) {
    return this.db.transaction(async (tx) => {
      // FOR UPDATE: kunci baris agar dua kasir tidak menimpa stok bersamaan
      const [b] = await tx
        .select({ stok: barang.stok })
        .from(barang)
        .where(and(eq(barang.id, barangId), eq(barang.tokoId, user.tokoId)))
        .for('update');
      if (!b) throw new NotFoundException('Barang tidak ditemukan');

      const stokBaru = jenis === 'MASUK' ? b.stok + qty : jenis === 'KELUAR' ? b.stok - qty : qty;
      if (stokBaru < 0) throw new BadRequestException(`Stok tidak cukup (sisa ${b.stok})`);

      await tx.update(barang).set({ stok: stokBaru }).where(eq(barang.id, barangId));
      const [m] = await tx
        .insert(mutasiStok)
        .values({ tokoId: user.tokoId, barangId, jenis, qty, stokSetelah: stokBaru, catatan, userId: user.sub })
        .returning();
      return m;
    });
  }

  riwayat(tokoId: string, barangId?: string) {
    return this.db.query.mutasiStok.findMany({
      where: and(eq(mutasiStok.tokoId, tokoId), barangId ? eq(mutasiStok.barangId, barangId) : undefined),
      with: { barang: { columns: { nama: true, sku: true } }, user: { columns: { nama: true } } },
      orderBy: [desc(mutasiStok.createdAt)],
      limit: 200,
    });
  }
}
