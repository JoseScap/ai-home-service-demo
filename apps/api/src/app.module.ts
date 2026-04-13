import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { AgentModule } from './agent/agent.module';
import { DatabaseModule } from './database/database.module';
import { CacheModule } from './cache/cache.module';
import { ChatsModule } from './chats/chats.module';
import { LoggerModule } from './logger';
import { MessengerModule } from './messenger/messenger.module';
import { ProductModule } from './product/product.module';
import { AuthModule } from './auth/auth.module';
import { ConstantsModule } from './constants/constants.module';
import { validateEnv } from './constants/env.schema';
import { ScheduleModule } from '@nestjs/schedule';
import { SupportModule } from './support/support.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ScheduleModule.forRoot(),
    ConstantsModule,
    LoggerModule,
    CacheModule,
    DatabaseModule,
    AgentModule,
    ChatsModule,
    MessengerModule,
    ProductModule,
    AuthModule,
    SupportModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
