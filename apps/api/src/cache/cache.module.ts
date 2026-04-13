import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { Global, Module } from '@nestjs/common';
import { createKeyv } from '@keyv/redis';
import { AppCacheService } from './cache.service';
import { RedisLockService } from './redis-lock.service';
import { ConstantsModule } from '../constants/constants.module';
import { ConstantsService } from '../constants/constants.service';

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      isGlobal: true,
      imports: [ConstantsModule],
      inject: [ConstantsService],
      useFactory: async (constants: ConstantsService) => {
        const redisUrl = constants.redisUrl;

        if (!redisUrl) {
          return {
            isGlobal: true,
          };
        }

        return {
          isGlobal: true,
          stores: [createKeyv(redisUrl)],
        };
      },
    }),
  ],
  providers: [AppCacheService, RedisLockService],
  exports: [AppCacheService, RedisLockService],
})
export class CacheModule {}
