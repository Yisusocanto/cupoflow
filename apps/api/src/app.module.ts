import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { resolve } from 'node:path';
import { validateEnv, type EnvConfig } from './config/env.schema';
import { DatabaseModule } from './infrastructure/database/database.module';
import { NotificationsModule } from './infrastructure/notifications/notifications.module';
import { QueuesModule } from './infrastructure/queues/queues.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { AuthModule } from './modules/auth/auth.module';
import { AvailabilityModule } from './modules/availability/availability.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CustomersModule } from './modules/customers/customers.module';
import { DemoResetModule } from './modules/demo-reset/demo-reset.module';
import { HealthModule } from './modules/health/health.module';
import { PublicBookingModule } from './modules/public-booking/public-booking.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { TenantSettingsModule } from './modules/tenant-settings/tenant-settings.module';
import { UsersModule } from './modules/users/users.module';
import { WaitlistModule } from './modules/waitlist/waitlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [resolve(process.cwd(), '../../.env'), resolve(process.cwd(), '.env')],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvConfig, true>) => ({
        throttlers: [
          {
            name: 'default',
            ttl: 60_000,
            limit: 120,
          },
        ],
        skipIf: () => configService.get('NODE_ENV', { infer: true }) === 'test',
      }),
    }),
    DatabaseModule,
    RedisModule,
    QueuesModule,
    NotificationsModule,
    AuthModule,
    CatalogModule,
    CustomersModule,
    AvailabilityModule,
    AppointmentsModule,
    AnalyticsModule,
    PublicBookingModule,
    TenantSettingsModule,
    UsersModule,
    WaitlistModule,
    RemindersModule,
    DemoResetModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
