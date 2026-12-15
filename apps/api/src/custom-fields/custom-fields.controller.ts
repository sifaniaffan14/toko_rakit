import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser, Roles, UserAktif } from '../common/decorators';
import { BuatFieldDto, UbahFieldDto } from './custom-fields.dto';
import { CustomFieldsService } from './custom-fields.service';

@Controller('custom-fields')
export class CustomFieldsController {
  constructor(private svc: CustomFieldsService) {}

  // Semua user boleh membaca definisi kolom (untuk merender form)
  @Get()
  daftar(@CurrentUser() u: UserAktif) {
    return this.svc.daftar(u.tokoId);
  }

  // Hanya pemilik yang boleh mengubah struktur kolom
  @Roles('PEMILIK')
  @Post()
  buat(@CurrentUser() u: UserAktif, @Body() dto: BuatFieldDto) {
    return this.svc.buat(u.tokoId, dto);
  }

  @Roles('PEMILIK')
  @Patch(':id')
  ubah(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UbahFieldDto) {
    return this.svc.ubah(u.tokoId, id, dto);
  }

  @Roles('PEMILIK')
  @Delete(':id')
  hapus(@CurrentUser() u: UserAktif, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.hapus(u.tokoId, id);
  }
}
