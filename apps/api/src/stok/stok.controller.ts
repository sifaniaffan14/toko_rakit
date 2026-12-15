import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { JenisMutasi, jenisMutasiEnum } from '../db/schema';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { ButuhModul, CurrentUser, UserAktif } from '../common/decorators';
import { StokService } from './stok.service';

class MutasiDto {
  @IsUUID() barangId: string;
  @IsIn(jenisMutasiEnum.enumValues) jenis: JenisMutasi;
  @Type(() => Number) @IsInt() @Min(0) qty: number;
  @IsOptional() @IsString() catatan?: string;
}

class HitungFisikDto {
  @IsUUID() barangId: string;
  @Type(() => Number) @IsInt() @Min(0) stokFisik: number;
}
class OpnameDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => HitungFisikDto)
  hasil: HitungFisikDto[];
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

  /** Endpoint milik modul Stok Opname: hanya bisa dipakai jika modulnya aktif. */
  @ButuhModul('stok_opname')
  @Post('opname')
  async opname(@CurrentUser() u: UserAktif, @Body() dto: OpnameDto) {
    const catatan = dto.catatan || 'Stok opname';
    const hasil = [];
    for (const h of dto.hasil) {
      hasil.push(await this.svc.catat(u, h.barangId, 'PENYESUAIAN', h.stokFisik, catatan));
    }
    return { disesuaikan: hasil.length };
  }
}
