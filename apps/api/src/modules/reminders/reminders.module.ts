import { Module } from '@nestjs/common';
import { RemindersService } from './reminders.service';
import { RemindersWorker } from './reminders.worker';

@Module({
  providers: [RemindersService, RemindersWorker],
  exports: [RemindersService],
})
export class RemindersModule {}
