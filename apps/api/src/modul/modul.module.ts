import { Global, Module } from '@nestjs/common';
import { ModulController } from './modul.controller';
import { ModulGuard } from './modul.guard';
import { ModulService } from './modul.service';

@Global()
@Module({
  controllers: [ModulController],
  providers: [ModulService, ModulGuard],
  exports: [ModulService, ModulGuard],
})
export class ModulModule {}
