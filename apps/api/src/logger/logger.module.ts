import { Module, Global } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerTraceInterceptor } from './logger-trace.interceptor';

/**
 * Logger module: provides trace ID correlation for production log filtering.
 * - Registers LoggerTraceInterceptor globally so every HTTP request gets a trace ID.
 * - Use createLogger(MyService.name) in services to get a logger that includes the trace ID.
 * - For non-HTTP entry points (e.g. cron jobs), wrap with runWithNewTraceId(() => { ... }).
 */
@Global()
@Module({
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggerTraceInterceptor,
    },
  ],
})
export class LoggerModule {}