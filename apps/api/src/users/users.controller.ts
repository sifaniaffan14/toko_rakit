import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';
import { and, asc, eq } from 'drizzle-orm';
import { CurrentUser, Roles, UserAktif } from '../common/decorators';
import { Db, InjectDb, isUniqueViolation } from '../db/db.module';
import { users } from '../db/schema';

class BuatUserDto {
  @IsString() @MinLength(2) nama: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsIn(['ADMIN', 'KASIR']) role: 'ADMIN' | 'KASIR';
}

const kolomPublik = { id: users.id, nama: users.nama, email: users.email, role: users.role, createdAt: users.createdAt };

/** User & Akses: pemilik mengelola akun admin dan kasir tokonya. */
@Roles('PEMILIK')
@Controller('users')
export class UsersController {
  constructor(@InjectDb() private db: Db) {}

  @Get()
  daftar(@CurrentUser() u: UserAktif) {
    return this.db.select(kolomPublik).from(users).where(eq(users.tokoId, u.tokoId)).orderBy(asc(users.createdAt));
  }

  @Post()
  async buat(@CurrentUser() u: UserAktif, @Body() dto: BuatUserDto) {
    try {
      const [baru] = await this.db
        .insert(users)
        .values({
          tokoId: u.tokoId,
          nama: dto.nama,
          email: dto.email.toLowerCase(),
          passwordHash: await bcrypt.hash(dto.password, 10),
          role: dto.role,
        })
        .returning(kolomPublik);
      return baru;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Email sudah dipakai');
      throw e;
    }
  }

  @Delete(':id')
  async hapus(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string) {
    if (id === u.sub) throw new BadRequestException('Tidak bisa menghapus akun sendiri');
    const res = await this.db
      .delete(users)
      .where(and(eq(users.id, id), eq(users.tokoId, u.tokoId)))
      .returning({ id: users.id })
      .catch(() => {
        // User yang sudah punya riwayat mutasi tidak bisa dihapus (foreign key)
        throw new BadRequestException('User ini sudah punya riwayat stok, jadi tidak bisa dihapus');
      });
    if (res.length === 0) throw new NotFoundException('User tidak ditemukan');
    return { ok: true };
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}
