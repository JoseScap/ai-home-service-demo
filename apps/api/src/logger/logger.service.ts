import { Injectable } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { getTraceId, getAndIncrementStep } from './logger.context';

const TRACE_PREFIX = (traceId: string, step?: number) =>
  `[trace=${traceId}${step !== undefined ? `:${step}` : ''}]`;

/** Logger that prefixes every message with the current trace ID for production filtering. */
@Injectable()
export class LoggerService {
  constructor(private readonly context: string) { }

  private formatMessage(message: unknown): string {
    const traceId = getTraceId();
    const step = getAndIncrementStep();
    const prefix = traceId ? `${TRACE_PREFIX(traceId, step)} ` : '';
    const messageStr = typeof message === 'object' && message !== null
      ? JSON.stringify(message)
      : String(message);
    return `${prefix}${messageStr}`;
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    Logger.log(this.formatMessage(message), this.context, ...optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    Logger.error(this.formatMessage(message), undefined, this.context, ...optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    Logger.warn(this.formatMessage(message), this.context, ...optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    Logger.debug(this.formatMessage(message), this.context, ...optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    Logger.verbose(this.formatMessage(message), this.context, ...optionalParams);
  }
}

/**
 * Factory to create a LoggerService instance for a given context (e.g. class name).
 * Use in services: private readonly logger = createLogger(WhatsappService.name);
 */
export function createLogger(context: string): LoggerService {
  return new LoggerService(context);
}