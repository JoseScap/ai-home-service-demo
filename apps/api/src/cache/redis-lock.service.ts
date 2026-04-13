import { Injectable } from '@nestjs/common';
import { createClient } from 'redis';
import { createLogger } from '../logger';
import { ConstantsService } from '../constants/constants.service';

@Injectable()
export class RedisLockService {
  private readonly client?: ReturnType<typeof createClient>;
  private readonly logger = createLogger(RedisLockService.name);

  constructor(private readonly constants: ConstantsService) {
    const redisUrl = this.constants.redisUrl;
    if (!redisUrl) return;

    const client = createClient({
      url: redisUrl,
    });

    client.on('error', () => {});

    client.connect().catch(() => {});

    this.client = client;
  }

  async withLock<T>(
    key: string,
    ttlMs: number,
    fn: () => Promise<T>,
  ): Promise<T> {
    if (!this.client) {
      return fn();
    }

    const lockValue = `${process.pid}-${Date.now()}-${Math.random()}`;
    const lockKey = `lock:${key}`;

    const ok = await this.client.set(lockKey, lockValue, {
      NX: true,
      PX: ttlMs,
    });

    if (ok !== 'OK') {
      this.logger.debug({ event: 'lock.not_acquired', key });
      return fn();
    }

    this.logger.debug({ event: 'lock.acquired', key });

    try {
      return await fn();
    } finally {
      const current = await this.client.get(lockKey);
      if (current === lockValue) {
        await this.client.del(lockKey);
      }

      this.logger.debug({ event: 'lock.released', key });
    }
  }
}
