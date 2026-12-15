import { Type } from 'class-transformer';
import { IsInt, IsObject, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class BuatBarangDto {
  /** Kosongkan untuk SKU otomatis (singkatan kategori + nama + nomor urut). */
  @IsOptional() @IsString() sku?: string;
  @IsString() @MinLength(1) nama: string;
  @IsOptional() @IsString() barcode?: string;
  @IsOptional() @IsString() kategoriId?: string;
  @IsOptional() @IsString() satuanId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) hargaBeli?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) hargaJual?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stokMinimum?: number;
  /** Stok awal dicatat sebagai mutasi MASUK, bukan ditulis langsung. */
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stokAwal?: number;
  /** Nilai custom field, mis. {"warna":"Merah"} */
  @IsOptional() @IsObject() atribut?: Record<string, unknown>;
}

export class UbahBarangDto {
  @IsOptional() @IsString() sku?: string;
  @IsOptional() @IsString() nama?: string;
  @IsOptional() @IsString() barcode?: string;
  @IsOptional() @IsString() kategoriId?: string;
  @IsOptional() @IsString() satuanId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) hargaBeli?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) hargaJual?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stokMinimum?: number;
  @IsOptional() @IsObject() atribut?: Record<string, unknown>;
}

export class CariBarangDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() kategoriId?: string;
  @IsOptional() @IsString() menipis?: string; // "1" = hanya stok di bawah minimum
}
