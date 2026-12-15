import { TipeField, tipeFieldEnum } from '../db/schema';
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';

export class BuatFieldDto {
  @IsString() label: string;

  /** Kunci di atribut barang. Huruf kecil, angka, underscore. Contoh: "warna", "exp_date". */
  @IsOptional()
  @Matches(/^[a-z][a-z0-9_]{0,39}$/, { message: 'kode hanya huruf kecil, angka, dan underscore' })
  kode?: string;

  @IsIn(tipeFieldEnum.enumValues) tipe: TipeField;

  @ValidateIf((o) => o.tipe === 'PILIHAN')
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  opsi?: string[];

  @IsOptional() @IsBoolean() wajib?: boolean;
  @IsOptional() @IsInt() urutan?: number;
}

export class UbahFieldDto {
  @IsOptional() @IsString() label?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) opsi?: string[];
  @IsOptional() @IsBoolean() wajib?: boolean;
  @IsOptional() @IsInt() urutan?: number;
}
