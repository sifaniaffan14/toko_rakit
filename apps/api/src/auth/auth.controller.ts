import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser, Public, UserAktif } from '../common/decorators';
import { DaftarDto, LoginDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Post('daftar')
  daftar(@Body() dto: DaftarDto) {
    return this.auth.daftar(dto);
  }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('saya')
  saya(@CurrentUser() user: UserAktif) {
    return user;
  }
}
