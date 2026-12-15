import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';
import { AuthModule } from './auth/auth.module';
import { BarangModule } from './barang/barang.module';
import { RolesGuard } from './common/roles.guard';
import { CustomFieldsModule } from './custom-fields/custom-fields.module';
import { DbModule } from './db/db.module';
import { DashboardModule } from './dashboard/dashboard.controller';
import { ModulGuard } from './modul/modul.guard';
import { ModulModule } from './modul/modul.module';
import { PengaturanModule } from './pengaturan/pengaturan.controller';
import { StokModule } from './stok/stok.module';
import { UsersModule } from './users/users.controller';

@Module({
  imports: [
    DbModule,
    AuthModule,
    CustomFieldsModule,
    BarangModule,
    StokModule,
    ModulModule,
    DashboardModule,
    UsersModule,
    PengaturanModule,
  ],
  providers: [
    // Semua endpoint wajib login, kecuali yang diberi @Public()
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Endpoint ber-@ButuhModul hanya jalan jika modulnya aktif di toko itu
    { provide: APP_GUARD, useClass: ModulGuard },
  ],
})
export class AppModule {}
