import { Module } from '@nestjs/common';
import { DemoResetService } from './demo-reset.service';
import { DemoResetWorker } from './demo-reset.worker';

@Module({
  providers: [DemoResetService, DemoResetWorker],
  exports: [DemoResetService],
})
export class DemoResetModule {}
