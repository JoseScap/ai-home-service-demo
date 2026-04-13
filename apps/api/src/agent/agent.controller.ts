import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AgentService } from './agent.service';

@Controller('agent')
@UseGuards(AuthGuard)
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('chat')
  async chat(
    @Body()
    body: {
      chatId?: string;
      message: string;
    },
  ) {
    return this.agentService.chat({
      chatId: body.chatId,
      message: body.message,
    });
  }
}
