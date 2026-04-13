import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { ChatsModule } from '../chats/chats.module';
import { ProductModule } from '../product/product.module';
import { SalesModule } from '../sales/sales.module';
import { SupportModule } from '../support/support.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule, ChatsModule, ProductModule, SalesModule, SupportModule],
  controllers: [AgentController],
  providers: [AgentService],
  exports: [AgentService],
})
export class AgentModule {}
