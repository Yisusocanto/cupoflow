import { Logger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { getAllowedCorsOrigins, type EnvConfig } from './config/env.schema';

const SLOW_REQUEST_THRESHOLD_MS = 1000;

export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<EnvConfig, true>);
  const nodeEnv = config.get('NODE_ENV', { infer: true });

  if (config.get('TRUST_PROXY', { infer: true }) === 'true') {
    const httpInstance = app.getHttpAdapter().getInstance() as {
      set?: (setting: string, val: unknown) => void;
    };
    httpInstance.set?.('trust proxy', 1);
  }

  app.use(helmet());

  if (nodeEnv === 'development' || nodeEnv === 'production') {
    const httpLogger = new Logger('HTTP');
    app.use((req: Request, res: Response, next: NextFunction) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        const durationMs = Date.now() - startedAt;
        const isHealthPing = req.originalUrl.startsWith('/api/v1/health') && res.statusCode < 400;
        const line = `${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`;

        if (nodeEnv === 'production') {
          if (res.statusCode >= 500) {
            httpLogger.error(line);
          } else if (res.statusCode >= 400) {
            httpLogger.warn(line);
          } else if (!isHealthPing && durationMs >= SLOW_REQUEST_THRESHOLD_MS) {
            httpLogger.warn(`SLOW ${line}`);
          }
          return;
        }

        if (res.statusCode >= 500) {
          httpLogger.error(line);
        } else if (res.statusCode >= 400) {
          httpLogger.warn(line);
        } else {
          httpLogger.log(line);
        }
      });
      next();
    });
  }

  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.enableCors({
    origin: getAllowedCorsOrigins(config.get('WEB_URL', { infer: true })),
    credentials: true,
  });
  app.enableShutdownHooks();
}
