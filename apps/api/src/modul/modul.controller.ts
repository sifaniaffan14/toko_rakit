import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { CurrentUser, Roles, UserAktif } from '../common/decorators';
import { ModulService } from './modul.service';

class SetAktifDto {
  @IsBoolean() aktif: boolean;
}

@Controller('modul')
export class ModulController {
  constructor(private svc: ModulService) {}

  // Semua user perlu tahu modul mana yang aktif (untuk menampilkan menu)
  @Get()
  daftar(@CurrentUser() u: UserAktif) {
    return this.svc.daftar(u.tokoId);
  }

  @Roles('PEMILIK')
  @Patch(':kode')
  setAktif(@CurrentUser() u: UserAktif, @Param('kode') kode: string, @Body() dto: SetAktifDto) {
    return this.svc.setAktif(u.tokoId, kode, dto.aktif);
  }
}
