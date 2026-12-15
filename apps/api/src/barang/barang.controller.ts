import { Body, Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { CurrentUser, Roles, UserAktif } from '../common/decorators';
import { Db, InjectDb } from '../db/db.module';
import { kategori, satuan } from '../db/schema';
import { BuatBarangDto, CariBarangDto, UbahBarangDto } from './barang.dto';
import { BarangService } from './barang.service';

@Controller()
export class BarangController {
  constructor(private svc: BarangService, @InjectDb() private db: Db) {}

  @Get('barang')
  daftar(@CurrentUser() u: UserAktif, @Query() q: CariBarangDto) {
    return this.svc.daftar(u.tokoId, q);
  }

  @Get('barang/:id')
  detail(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.detail(u.tokoId, id);
  }

  @Roles('PEMILIK', 'ADMIN')
  @Post('barang')
  buat(@CurrentUser() u: UserAktif, @Body() dto: BuatBarangDto) {
    return this.svc.buat(u, dto);
  }

  @Roles('PEMILIK', 'ADMIN')
  @Patch('barang/:id')
  ubah(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UbahBarangDto) {
    return this.svc.ubah(u.tokoId, id, dto);
  }

  @Roles('PEMILIK')
  @Delete('barang/:id')
  hapus(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.hapus(u.tokoId, id);
  }

  // Data pendukung untuk form
  @Get('satuan')
  satuan(@CurrentUser() u: UserAktif) {
    return this.db.select().from(satuan).where(eq(satuan.tokoId, u.tokoId)).orderBy(asc(satuan.nama));
  }

  @Get('kategori')
  kategori(@CurrentUser() u: UserAktif) {
    return this.db.select().from(kategori).where(eq(kategori.tokoId, u.tokoId)).orderBy(asc(kategori.nama));
  }

  @Roles('PEMILIK', 'ADMIN')
  @Post('kategori')
  async buatKategori(@CurrentUser() u: UserAktif, @Body('nama') nama: string) {
    const [k] = await this.db
      .insert(kategori)
      .values({ tokoId: u.tokoId, nama: String(nama ?? '').trim() || 'Tanpa nama' })
      .returning();
    return k;
  }

  @Roles('PEMILIK', 'ADMIN')
  @Patch('kategori/:id')
  async ubahKategori(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string, @Body('nama') nama: string) {
    const [k] = await this.db
      .update(kategori)
      .set({ nama: String(nama ?? '').trim() || 'Tanpa nama' })
      .where(and(eq(kategori.id, id), eq(kategori.tokoId, u.tokoId)))
      .returning();
    if (!k) throw new NotFoundException('Kategori tidak ditemukan');
    return k;
  }

  // onDelete: 'set null' di barang.kategoriId -> barang yang memakai kategori ini
  // otomatis jadi tanpa kategori, tidak perlu pengecekan manual di sini.
  @Roles('PEMILIK', 'ADMIN')
  @Delete('kategori/:id')
  async hapusKategori(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string) {
    const res = await this.db
      .delete(kategori)
      .where(and(eq(kategori.id, id), eq(kategori.tokoId, u.tokoId)))
      .returning({ id: kategori.id });
    if (res.length === 0) throw new NotFoundException('Kategori tidak ditemukan');
    return { ok: true };
  }
}
