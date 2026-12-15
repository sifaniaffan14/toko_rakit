import { Body, Controller, Get, Module, Put } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { and, eq } from 'drizzle-orm';
import { CurrentUser, Roles, UserAktif } from '../common/decorators';
import { Db, InjectDb } from '../db/db.module';
import { pengaturan, toko } from '../db/schema';

class StrukDto {
  @IsOptional() @IsString() @MaxLength(60) judul?: string;
  @IsOptional() @IsString() @MaxLength(200) alamat?: string;
  @IsOptional() @IsString() @MaxLength(30) telepon?: string;
  @IsOptional() @IsString() @MaxLength(200) catatanBawah?: string;
  @IsOptional() @IsBoolean() tampilkanSku?: boolean;
}

@Controller('pengaturan')
export class PengaturanController {
  constructor(@InjectDb() private db: Db) {}

  /** Template struk. Bila belum diatur, pakai nilai bawaan dari nama toko. */
  @Get('struk')
  async getStruk(@CurrentUser() u: UserAktif) {
    const [row] = await this.db
      .select()
      .from(pengaturan)
      .where(and(eq(pengaturan.tokoId, u.tokoId), eq(pengaturan.kunci, 'struk')));
    const [t] = await this.db.select({ nama: toko.nama }).from(toko).where(eq(toko.id, u.tokoId));
    return {
      judul: t.nama,
      alamat: '',
      telepon: '',
      catatanBawah: 'Terima kasih sudah berbelanja!',
      tampilkanSku: false,
      ...(row?.nilai ?? {}),
    };
  }

  @Roles('PEMILIK')
  @Put('struk')
  async setStruk(@CurrentUser() u: UserAktif, @Body() dto: StrukDto) {
    const [lama] = await this.db
      .select({ nilai: pengaturan.nilai })
      .from(pengaturan)
      .where(and(eq(pengaturan.tokoId, u.tokoId), eq(pengaturan.kunci, 'struk')));
    const nilai = { ...(lama?.nilai ?? {}), ...dto };
    await this.db
      .insert(pengaturan)
      .values({ tokoId: u.tokoId, kunci: 'struk', nilai })
      .onConflictDoUpdate({ target: [pengaturan.tokoId, pengaturan.kunci], set: { nilai } });
    return this.getStruk(u);
  }
}

@Module({ controllers: [PengaturanController] })
export class PengaturanModule {}
