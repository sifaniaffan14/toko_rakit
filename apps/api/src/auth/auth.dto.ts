import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class DaftarDto {
  @IsString() @MinLength(2) namaToko: string;
  @IsOptional() @IsString() jenisUsaha?: string;
  @IsString() @MinLength(2) nama: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
