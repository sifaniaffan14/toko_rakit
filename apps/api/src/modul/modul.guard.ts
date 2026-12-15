import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BUTUH_MODUL, UserAktif } from '../common/decorators';
import { cariModul } from './katalog';
import { ModulService } from './modul.service';

/** Menolak endpoint ber-@ButuhModul jika modulnya belum diaktifkan toko. */
@Injectable()
export class ModulGuard implements CanActivate {
  constructor(private reflector: Reflector, private modul: ModulService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const kode = this.reflector.getAllAndOverride<string>(BUTUH_MODUL, [ctx.getHandler(), ctx.getClass()]);
    if (!kode) return true;
    const user: UserAktif | undefined = ctx.switchToHttp().getRequest().user;
    if (user && (await this.modul.isAktif(user.tokoId, kode))) return true;
    throw new ForbiddenException(`Aktifkan modul "${cariModul(kode)?.nama ?? kode}" dulu di menu Modul`);
  }
}
