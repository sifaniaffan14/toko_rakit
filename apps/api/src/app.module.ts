import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';
import { AuthModule } from './auth/auth.module';
import { BarangModule } from './barang/barang.module';
import { RolesGuard } from './common/roles.guard';
import { CustomFieldsModule } from './custom-fields/custom-fields.module';
import { DbModule } from './db/db.module';
import { StokModule } from './stok/stok.module';

@Module({
  imports: [
    DbModule,
    AuthModule,
    CustomFieldsModule,
    BarangModule,
    StokModule,
  ],
  providers: [
    // Semua endpoint wajib login, kecuali yang diberi @Public()
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
