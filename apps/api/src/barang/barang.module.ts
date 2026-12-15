import { Module } from '@nestjs/common';
import { CustomFieldsModule } from '../custom-fields/custom-fields.module';
import { BarangController } from './barang.controller';
import { BarangService } from './barang.service';

@Module({
  imports: [CustomFieldsModule],
  controllers: [BarangController],
  providers: [BarangService],
})
export class BarangModule {}
