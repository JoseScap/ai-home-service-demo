import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import {
  getLoggerContextStorage,
  generateTraceId,
} from './logger.context';

/** Header to read incoming trace ID (e.g. from gateway or client) for cross-service correlation. */
const REQUEST_ID_HEADER = 'x-request-id';
const TRACE_ID_HEADER = 'x-trace-id';
/** Header to echo back so clients can report the trace ID when reporting issues. */
const RESPONSE_TRACE_HEADER = 'x-trace-id';

/**
 * Interceptor that assigns a trace ID to each incoming HTTP request and runs
 * the request handler within that async context. All logs emitted during the
 * request will include the same trace ID for filtering in production.
 *
 * Best practices:
 * - Uses AsyncLocalStorage so context propagates through the entire async chain (no manual passing).
 * - Honors X-Request-Id or X-Trace-Id when present for cross-service tracing.
 * - Echoes trace ID in response header so clients can report it.
 */
@Injectable()
export class LoggerTraceInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const incomingId =
      (request.headers[REQUEST_ID_HEADER] as string) ??
      (request.headers[TRACE_ID_HEADER] as string);
    const traceId = incomingId?.trim() || generateTraceId();
    const storage = getLoggerContextStorage();

    return new Observable((subscriber) => {
      storage.run({ traceId, step: 0 }, () => {
        next.handle().pipe(
          tap(() => {
            const res = context.switchToHttp().getResponse();
            res.setHeader(RESPONSE_TRACE_HEADER, traceId);
          }),
        ).subscribe({
          next: (value) => subscriber.next(value),
          error: (err) => {
            const res = context.switchToHttp().getResponse();
            if (typeof res.setHeader === 'function') {
              res.setHeader(RESPONSE_TRACE_HEADER, traceId);
            }
            subscriber.error(err);
          },
          complete: () => subscriber.complete(),
        });
      });
    });
  }
}