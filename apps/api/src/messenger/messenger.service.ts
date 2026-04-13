import { Injectable } from '@nestjs/common';
import { AgentService } from '../agent/agent.service';
import { createLogger } from '../logger/logger.service';
import { ConstantsService } from '../constants/constants.service';

@Injectable()
export class MessengerService {
  private readonly logger = createLogger(MessengerService.name);

  constructor(
    private readonly agentService: AgentService,
    private readonly constants: ConstantsService,
  ) { }

  private getFirstString(value: unknown): string | null {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (Array.isArray(value)) {
      for (const v of value) {
        const s = this.getFirstString(v);
        if (s) return s;
      }
    }
    return null;
  }

  async handleWebhook(body: { contact_id: string; content: string }): Promise<{ reply_text: string; contact_id: string }> {
    this.logger.log({ manychatWebhookBody: body });

    const supportsAudio = this.constants.messengerSupportsAudio;

    const agentRes = await this.agentService.chat({
      chatId: body.contact_id ?? undefined,
      message: body.content,
      source: 'messenger',
      enableTts: supportsAudio,
    });

    const replyText = String((agentRes as any)?.response ?? '').trim() || 'ok';
    return { reply_text: replyText, contact_id: agentRes.chatId };
  }
}
