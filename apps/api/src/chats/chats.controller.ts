import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { ChatsService } from './chats.service';
import type { ChatLeadStatus, ChatQueueStatus, ChatSupportStatus } from './chat.schema';

@Controller('chats')
@UseGuards(AuthGuard)
export class ChatsController {
  constructor(private readonly chatsService: ChatsService) {}

  @Get()
  async list(
    @Query('limit') limit?: string,
    @Query('leadStatus') leadStatus?: ChatLeadStatus,
    @Query('queueStatus') queueStatus?: ChatQueueStatus,
    @Query('supportStatus') supportStatus?: ChatSupportStatus,
  ) {
    const parsedLimit = Number(limit);
    return this.chatsService.listInbox(
      Number.isFinite(parsedLimit) ? parsedLimit : 100,
      leadStatus,
      queueStatus,
      supportStatus,
    );
  }

  @Get(':externalChatId')
  async getOne(@Param('externalChatId') externalChatId: string) {
    return this.chatsService.getConversationByExternalChatId(externalChatId);
  }

  @Post()
  async create(@Body() body?: { source?: string }) {
    return this.chatsService.createEmpty(body?.source ?? 'simulator');
  }

  @Patch(':externalChatId/lead-status')
  async updateLeadStatus(
    @Param('externalChatId') externalChatId: string,
    @Body() body: { leadStatus: ChatLeadStatus },
  ) {
    return this.chatsService.updateLeadStatusByExternalChatId(
      externalChatId,
      body.leadStatus,
    );
  }
}
