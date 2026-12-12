import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

const EXCLUSION_ERROR_PATTERNS = [
  '23P01',
  'appointments_no_overlap',
  'exclusion constraint',
] as const;

export function isExclusionViolationError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError ||
    error instanceof Prisma.PrismaClientUnknownRequestError
  ) {
    const normalized = error.message.toLowerCase();
    return EXCLUSION_ERROR_PATTERNS.some((pattern) =>
      normalized.includes(pattern.toLowerCase()),
    );
  }

  return false;
}

@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        response.status(status).json({
          statusCode: status,
          message: payload,
          path: request.url,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      response.status(status).json(payload);
      return;
    }

    if (isExclusionViolationError(exception)) {
      this.sendError(
        response,
        request,
        HttpStatus.CONFLICT,
        'Time slot overlaps with an existing active appointment',
      );
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        this.sendError(response, request, HttpStatus.CONFLICT, 'Resource already exists');
        return;
      }
      if (exception.code === 'P2003') {
        this.sendError(
          response,
          request,
          HttpStatus.BAD_REQUEST,
          'Invalid related resource reference',
        );
        return;
      }
      if (exception.code === 'P2025') {
        this.sendError(response, request, HttpStatus.NOT_FOUND, 'Resource not found');
        return;
      }
    }

    const message = exception instanceof Error ? exception.message : 'Unexpected server error';
    this.logger.error(
      `Unhandled exception on ${request.method} ${request.url}: ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );
    this.sendError(
      response,
      request,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Internal server error',
    );
  }

  private sendError(
    response: Response,
    request: Request,
    statusCode: HttpStatus,
    message: string,
  ): void {
    response.status(statusCode).json({
      statusCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
