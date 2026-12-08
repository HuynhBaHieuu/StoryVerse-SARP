import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ApiErrorBody } from '@storyverse/shared';
import type { Response } from 'express';

/** Turns any thrown error into { success: false, error }. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') message = body;
      else {
        const m = (body as { message?: string | string[] }).message;
        if (Array.isArray(m)) {
          message = 'Validation failed';
          details = m;
        } else if (m) message = m;
      }
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002'
    ) {
      status = HttpStatus.CONFLICT;
      message = 'Resource already exists';
    } else {
      this.logger.error(exception);
    }

    const payload: ApiErrorBody = {
      success: false,
      error: { statusCode: status, code: HttpStatus[status] ?? 'ERROR', message, details },
    };
    res.status(status).json(payload);
  }
}
