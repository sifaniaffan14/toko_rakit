import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { UserAktif } from '../common/decorators';
import { Db, InjectDb, isUniqueViolation } from '../db/db.module';
import { satuan, toko, User, users } from '../db/schema';
import { DaftarDto, LoginDto } from './auth.dto';

const SATUAN_AWAL = ['pcs', 'lusin', 'dus', 'kg'];

@Injectable()
export class AuthService {
  constructor(@InjectDb() private db: Db, private jwt: JwtService) {}

  /** Daftar = membuat toko baru + akun pemiliknya sekaligus (satu transaksi). */
  async daftar(dto: DaftarDto) {
    const email = dto.email.toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      const { user, namaToko } = await this.db.transaction(async (tx) => {
        const [t] = await tx.insert(toko).values({ nama: dto.namaToko, jenisUsaha: dto.jenisUsaha }).returning();
        await tx.insert(satuan).values(SATUAN_AWAL.map((nama) => ({ tokoId: t.id, nama })));
        const [u] = await tx
          .insert(users)
          .values({ tokoId: t.id, nama: dto.nama, email, passwordHash, role: 'PEMILIK' })
          .returning();
        return { user: u, namaToko: t.nama };
      });
      return this.buatSesi(user, namaToko);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Email sudah terdaftar');
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const [row] = await this.db
      .select({ user: users, namaToko: toko.nama })
      .from(users)
      .innerJoin(toko, eq(users.tokoId, toko.id))
      .where(eq(users.email, dto.email.toLowerCase()));
    if (!row || !(await bcrypt.compare(dto.password, row.user.passwordHash))) {
      throw new UnauthorizedException('Email atau password salah');
    }
    return this.buatSesi(row.user, row.namaToko);
  }

  private async buatSesi(user: User, namaToko: string) {
    const payload: UserAktif = { sub: user.id, tokoId: user.tokoId, role: user.role };
    return {
      token: await this.jwt.signAsync(payload),
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role, tokoId: user.tokoId, namaToko },
    };
  }
}
