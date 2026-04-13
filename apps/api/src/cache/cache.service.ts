import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

@Injectable()
export class AppCacheService {
  private readonly timeoutMs = 250;

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  private readonly timeoutSentinel = Symbol('cache_timeout');

  private async withTimeout<T>(
    opName: string,
    key: string,
    fn: () => Promise<T>,
  ): Promise<T | undefined> {
    try {
      const result = await Promise.race([
        fn(),
        new Promise<typeof this.timeoutSentinel>((resolve) => {
          setTimeout(() => resolve(this.timeoutSentinel), this.timeoutMs);
        }),
      ]);

      if (result === this.timeoutSentinel) {
        return undefined;
      }

      return result as T;
    } catch (e) {
      return undefined;
    }
  }

  async get<T>(key: string): Promise<T | undefined> {
    const result = await this.withTimeout<T | undefined>('get', key, async () => {
      return this.cacheManager.get<T>(key);
    });

    return result ?? undefined;
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    if (ttlMs == null) {
      await this.withTimeout('set', key, async () => {
        await this.cacheManager.set(key, value);
        return true as const;
      });
      return;
    }

    await this.withTimeout('set', key, async () => {
      await this.cacheManager.set(key, value, ttlMs);
      return true as const;
    });
  }

  async delete(key: string): Promise<void> {
    await this.withTimeout('del', key, async () => {
      await this.cacheManager.del(key);
      return true as const;
    });
  }
}
