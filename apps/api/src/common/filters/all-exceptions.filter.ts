import {
  type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorBody } from '@equora/shared';

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT',
  422: 'UNPROCESSABLE', 429: 'RATE_LIMITED',
};

/** Domain errors thrown with { code, message } keep their code; everything else maps to a stable envelope. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request & { id?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred.';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      code = STATUS_CODES[status] ?? 'ERROR';
      if (status === 429) { res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.', ...(req.id ? { correlationId: String(req.id) } : {}) } } satisfies ApiErrorBody); return; }
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const b = body as Record<string, unknown>;
        if (typeof b.code === 'string') code = b.code;
        if (Array.isArray(b.message)) {
          code = 'VALIDATION_FAILED';
          message = 'Request validation failed.';
          details = { issues: b.message };
        } else if (typeof b.message === 'string') {
          message = b.message;
        }
        if (b.details !== undefined) details = b.details;
      }
    } else {
      // Never leak internals for unexpected errors; log with the correlation id instead.
      this.log.error({ err: exception, correlationId: req.id }, 'Unhandled exception');
    }

    const body: ApiErrorBody = {
      success: false,
      error: { code, message, ...(details !== undefined ? { details } : {}), ...(req.id ? { correlationId: String(req.id) } : {}) },
    };
    res.status(status).json(body);
  }
}
