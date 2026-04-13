import { Module } from '@nestjs/common';
import { MessengerService } from './messenger.service';
import { MessengerController } from './messenger.controller';
import { AgentModule } from '../agent/agent.module';

@Module({
  imports: [AgentModule],
  providers: [MessengerService],
  controllers: [MessengerController]
})
export class MessengerModule {}
