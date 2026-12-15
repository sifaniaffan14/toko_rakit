import { Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { Db, InjectDb } from '../db/db.module';
import { tokoModul } from '../db/schema';
import { cariModul, KATALOG_MODUL } from './katalog';

@Injectable()
export class ModulService {
  constructor(@InjectDb() private db: Db) {}

  /** Katalog lengkap + status aktif untuk toko ini. */
  async daftar(tokoId: string) {
    const rows = await this.db.select().from(tokoModul).where(eq(tokoModul.tokoId, tokoId));
    const aktif = new Map(rows.map((r) => [r.modulKode, r.aktif]));
    return KATALOG_MODUL.map((m) => ({ ...m, aktif: aktif.get(m.kode) ?? false }));
  }

  async setAktif(tokoId: string, kode: string, aktif: boolean) {
    const m = cariModul(kode);
    if (!m) throw new NotFoundException('Modul tidak ditemukan');
    // Upsert: data milik modul tidak dihapus saat dimatikan, hanya statusnya
    await this.db
      .insert(tokoModul)
      .values({ tokoId, modulKode: kode, aktif })
      .onConflictDoUpdate({
        target: [tokoModul.tokoId, tokoModul.modulKode],
        set: { aktif, updatedAt: new Date() },
      });
    return { ...m, aktif };
  }

  async isAktif(tokoId: string, kode: string) {
    const [r] = await this.db
      .select({ aktif: tokoModul.aktif })
      .from(tokoModul)
      .where(and(eq(tokoModul.tokoId, tokoId), eq(tokoModul.modulKode, kode)));
    return r?.aktif ?? false;
  }
}
