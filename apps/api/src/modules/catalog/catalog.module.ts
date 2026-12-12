import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CatalogService } from './catalog.service';
import { ServicesController } from './services.controller';
import { SpecialistsController } from './specialists.controller';
import { TimeOffController } from './time-off.controller';

@Module({
  imports: [AuthModule],
  controllers: [SpecialistsController, ServicesController, TimeOffController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
