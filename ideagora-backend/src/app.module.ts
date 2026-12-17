import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OutboxModule, OutboxStorage } from '@nestjs/outbox';
import { fromPrisma, PostgresOutboxStore } from '@nestjs/outbox/postgres';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthenticationModule } from './modules/authentication/authentication.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UniversitiesModule } from './modules/universities/universities.module.js';
import { AdministrationModule } from './modules/administration/administration.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { PrismaService } from './prisma/prisma.service.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    OutboxModule.forRoot({
      relay: {
        pollInterval: '1s',
        lease: '60s',
        publishTimeout: '30s',
        batchSize: 20,
        concurrency: 3,
      },
      retry: {
        attempts: 8,
        backoff: { delay: '5s', maxDelay: '15m' },
      },
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'ideagora-backend',
    }),
    PrismaModule,
    AuthenticationModule,
    UniversitiesModule,
    AdministrationModule,
    ProfilesModule,
    ProjectsModule,
    NotificationsModule,
    UsersModule,
    ModerationModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: PostgresOutboxStore,
      inject: [PrismaService, OutboxStorage],
      useFactory: (prisma: PrismaService, storage: OutboxStorage) =>
        new PostgresOutboxStore(
          {
            executor: fromPrisma(prisma, {
              maxWait: '15s',
              timeout: '2m',
            }),
            migrate: process.env.NODE_ENV !== 'production',
          },
          storage,
        ),
    },
  ],
})
export class AppModule {}
