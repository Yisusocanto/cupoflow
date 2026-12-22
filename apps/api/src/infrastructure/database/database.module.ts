import { Global, Module } from '@nestjs/common';
import { DemoPolicyService } from './demo-policy.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, DemoPolicyService],
  exports: [PrismaService, DemoPolicyService],
})
export class DatabaseModule {}
