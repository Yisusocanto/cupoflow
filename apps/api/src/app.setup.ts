import { Logger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import type { EnvConfig } from './config/env.schema';

export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<EnvConfig, true>);

  if (config.get('NODE_ENV', { infer: true }) === 'development') {
    const httpLogger = new Logger('HTTP');
    app.use((req: Request, res: Response, next: NextFunction) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        const durationMs = Date.now() - startedAt;
        const line = `${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`;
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
    origin: config.get('WEB_URL', { infer: true }),
    credentials: true,
  });
  app.enableShutdownHooks();
}
