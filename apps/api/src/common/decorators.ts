import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '../db/schema';

/** Isi token JWT yang menempel di setiap request setelah login. */
export interface UserAktif {
  sub: string; // id user
  tokoId: string;
  role: Role;
}

export const IS_PUBLIC = 'isPublic';
/** Endpoint boleh diakses tanpa login (mis. daftar & login). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const ROLES = 'roles';
/** Batasi endpoint ke role tertentu, mis. @Roles('PEMILIK'). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

/** Ambil user yang sedang login: @CurrentUser() user: UserAktif */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): UserAktif => {
  return ctx.switchToHttp().getRequest().user;
});

export const BUTUH_MODUL = 'butuhModul';
/** Endpoint hanya bisa dipakai jika toko sudah mengaktifkan modul ini, mis. @ButuhModul('stok_opname'). */
export const ButuhModul = (kode: string) => SetMetadata(BUTUH_MODUL, kode);
