import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { JenisMutasi, jenisMutasiEnum } from '../db/schema';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { CurrentUser, UserAktif } from '../common/decorators';
import { StokService } from './stok.service';

class MutasiDto {
  @IsUUID() barangId: string;
  @IsIn(jenisMutasiEnum.enumValues) jenis: JenisMutasi;
  @Type(() => Number) @IsInt() @Min(0) qty: number;
  @IsOptional() @IsString() catatan?: string;
}

@Controller('stok')
export class StokController {
  constructor(private svc: StokService) {}

  // Kasir, admin, dan pemilik semuanya boleh mencatat mutasi
  @Post('mutasi')
  catat(@CurrentUser() u: UserAktif, @Body() dto: MutasiDto) {
    return this.svc.catat(u, dto.barangId, dto.jenis, dto.qty, dto.catatan);
  }

  @Get('mutasi')
  riwayat(@CurrentUser() u: UserAktif, @Query('barangId') barangId?: string) {
    return this.svc.riwayat(u.tokoId, barangId);
  }
}
