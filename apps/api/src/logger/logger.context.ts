import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

const TRACE_ID_LENGTH = 12;

export interface LoggerContextData {
  traceId: string;
  step: number;
}

const loggerContext = new AsyncLocalStorage<LoggerContextData>();

/**
 * Generates a short trace ID for log correlation (e.g. in production log aggregators).
 */
export function generateTraceId(): string {
  return randomUUID().replace(/-/g, '').slice(0, TRACE_ID_LENGTH);
}

/**
 * Returns the current trace ID from async context, or undefined if not in a traced context.
 */
export function getTraceId(): string | undefined {
  return loggerContext.getStore()?.traceId;
}

/**
 * Returns the current step and increments it.
 */
export function getAndIncrementStep(): number | undefined {
  const store = loggerContext.getStore();
  if (!store) return undefined;
  return store.step++;
}

/**
 * Runs the given function within a new async context that has the provided trace ID.
 * Use this for entry points that are not HTTP (e.g. cron jobs, queue handlers).
 */
export function runWithTraceId<T>(traceId: string, fn: () => T): T;
export function runWithTraceId<T>(traceId: string, fn: () => Promise<T>): Promise<T>;
export function runWithTraceId<T>(
  traceId: string,
  fn: () => T | Promise<T>,
): T | Promise<T> {
  return loggerContext.run({ traceId, step: 0 }, fn) as T | Promise<T>;
}

/**
 * Runs the given function within a new async context with an auto-generated trace ID.
 */
export function runWithNewTraceId<T>(fn: () => T): T;
export function runWithNewTraceId<T>(fn: () => Promise<T>): Promise<T>;
export function runWithNewTraceId<T>(
  fn: () => T | Promise<T>,
): T | Promise<T> {
  return runWithTraceId(generateTraceId(), fn);
}

/**
 * Internal: used by the interceptor to run the request handler with a trace ID.
 */
export function getLoggerContextStorage(): AsyncLocalStorage<LoggerContextData> {
  return loggerContext;
}