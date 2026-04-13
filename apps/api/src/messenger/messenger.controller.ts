import { Body, Controller, Post } from '@nestjs/common';
import { MessengerService } from './messenger.service';

@Controller('messenger')
export class MessengerController {
  constructor(private readonly messengerService: MessengerService) { }

  @Post('webhook')
  async webhook(@Body() body: { contact_id: string; content: string }) {
    return this.messengerService.handleWebhook(body);
  }
}
