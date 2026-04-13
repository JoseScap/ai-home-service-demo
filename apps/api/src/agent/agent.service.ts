import { Injectable } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import crypto from 'crypto';
import { RedisLockService } from '../cache/redis-lock.service';
import { ChatsService } from '../chats/chats.service';
import { ProductService } from '../product/product.service';
import { SalesService } from '../sales/sales.service';
import { createAgentGraph } from './agent.graph';
import { AgentState } from './agent.types';
import { createLogger } from '../logger';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { ConstantsService } from '../constants/constants.service';
import { SupportService } from '../support/support.service';

@Injectable()
export class AgentService {
  private readonly graph: ReturnType<typeof createAgentGraph>;
  private readonly logger = createLogger(AgentService.name);

  private async sleep(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return;
    await new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  private shouldGenerateTts(text: string) {
    const t = (text ?? '').trim();
    if (!t) return false;
    if (t.length > 140) return false;
    if (t.includes('\n- ') || t.includes('SKU:') || /\bUSD\b/i.test(t)) return false;
    if (/\btotal\b/i.test(t) && /\d/.test(t)) return false;
    return true;
  }

  private toTtsText(text: string) {
    const t = String(text ?? '').trim();
    if (!t) return t;

    const hasTerminalPunctuation = /[.!?…]$/.test(t);
    const withPunctuation = hasTerminalPunctuation ? t : `${t}.`;
    return withPunctuation
      .replace(/\s+/g, ' ')
      .replace(/\?\./g, '?')
      .replace(/\!\./g, '!');
  }

  private async generateTts(text: string): Promise<{ mime: string; base64: string } | null> {
    const enabled = this.constants.elevenLabsTtsEnabled;
    if (!enabled) return null;

    const apiKey = this.constants.elevenLabsApiKey!;
    const voiceId = this.constants.elevenLabsVoiceId!;
    const outputFormat = this.constants.elevenLabsOutputFormat! as any;
    const stability = this.constants.elevenLabsStability!;
    const similarityBoost = this.constants.elevenLabsSimilarityBoost!;
    const style = this.constants.elevenLabsStyle!;
    const useSpeakerBoost = this.constants.elevenLabsUseSpeakerBoost!;

    const client = new ElevenLabsClient({ apiKey });

    try {
      const audioRes = await client.textToSpeech.convert(voiceId, {
        text: this.toTtsText(text),
        outputFormat,
        voiceSettings: {
          stability: Number.isFinite(stability) ? stability : 0.55,
          similarityBoost: Number.isFinite(similarityBoost) ? similarityBoost : 0.65,
          style: Number.isFinite(style) ? style : 0.25,
          useSpeakerBoost,
        } as any,
      });

      const stream: ReadableStream<Uint8Array> = (audioRes as any)?.data ?? (audioRes as any);
      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
      }

      const buf = Buffer.concat(chunks.map((c) => Buffer.from(c)));
      return { mime: 'audio/mpeg', base64: buf.toString('base64') };
    } catch (err: any) {
      const status = err?.statusCode ?? err?.status ?? err?.response?.status;
      const errText =
        err?.body != null
          ? typeof err.body === 'string'
            ? err.body
            : JSON.stringify(err.body)
          : err?.message;

      this.logger.debug({ event: 'tts.elevenlabs.error', status, errText });
      return null;
    }
  }

  constructor(
    private readonly lockService: RedisLockService,
    private readonly constants: ConstantsService,
    private readonly chatsService: ChatsService,
    private readonly productService: ProductService,
    private readonly salesService: SalesService,
    private readonly supportService: SupportService,
  ) {
    // Acá se construye el grafo.
    // Siguiente paso sugerido: agregar más nodos y un router en `agent.graph.ts`.
    const apiKey = this.constants.openAiApiKey;
    const model = this.constants.openAiModel;
    const temperature = this.constants.routerTemperature;

    const llm = new ChatOpenAI({
      apiKey,
      model,
      temperature,
    });

    this.graph = createAgentGraph({
      llm,
      productService: this.productService,
      salesService: this.salesService,
      supportService: this.supportService,
    });
  }

  async chat(params: {
    chatId?: string;
    message: string;
    source?: string;
    enableTts?: boolean;
  }) {
    // TODO: definí tu estrategia de sesión.
    // Ejemplo: usar un chatId de WhatsApp, un customerId, un UUID, etc.
    const sessionId = params.chatId ?? crypto.randomUUID();

    return this.lockService.withLock(sessionId, 12_000, async () => {
      this.logger.debug({ event: 'agent.chat.start', sessionId });
      const chat = await this.chatsService.getOrCreateByExternalChatId(
        sessionId,
        params.source,
      );

      const isAlreadyHandedOff =
        Boolean((chat as any)?.needsHuman) ||
        ['handoff_pending', 'handed_off', 'closed'].includes(String((chat as any)?.status ?? ''));

      await this.chatsService.append(chat._id, 'user', params.message);

      if (isAlreadyHandedOff) {
        this.logger.debug({ event: 'agent.chat.skip_already_handed_off', sessionId });
        await this.chatsService.markNeedsHuman(chat._id, (chat as any)?.handoffReason);
        return {
          chatId: sessionId,
          response: '',
        };
      }

      const recent = await this.chatsService.listRecent(chat._id, 20);
      const history: NonNullable<AgentState['history']> = recent.map((m: any) => {
        const role: 'user' | 'assistant' | 'system' =
          m?.role === 'user'
            ? 'user'
            : m?.role === 'system'
              ? 'system'
              : 'assistant';
        return {
          role,
          content: String(m?.content ?? ''),
        };
      });

      const graph = await this.chatsService.getGraphState(chat._id);

      const previous = (graph?.state ?? {}) as Partial<AgentState>;

      const initialState: AgentState = {
        sessionId,
        userMessage: params.message,
        history,
        finalResponse: '',
        intent: previous.intent ?? 'unknown',
        needsHuman: previous.needsHuman ?? false,
        leadStatus: ((chat as any)?.leadStatus ?? previous.leadStatus ?? 'nuevo') as AgentState['leadStatus'],
        supportStatus: ((chat as any)?.supportStatus ??
          previous.supportStatus ??
          'sin_soporte') as AgentState['supportStatus'],
        queueStatus: ((chat as any)?.queueStatus ??
          previous.queueStatus ??
          'normal') as AgentState['queueStatus'],
        chatMongoId: String(chat._id),
        orderNumber: previous.orderNumber,
        supportCaseNumber: previous.supportCaseNumber,
        handoffReason: previous.handoffReason,
        entities: previous.entities,
        supportAction: previous.supportAction,
        salesAction: previous.salesAction,
        selectedSku: previous.selectedSku,
        awaitingSalesConfirmation: previous.awaitingSalesConfirmation,
      };

      const finalState: AgentState = await this.graph.invoke(initialState);
      this.logger.debug({ event: 'agent.chat.graph_done', sessionId, intent: finalState.intent, needsHuman: finalState.needsHuman });

      const responseText =
        finalState.needsHuman && !String(finalState.finalResponse ?? '').trim()
          ? 'Dale, perfecto. Bancame un toque que ya te lo gestiono.'
          : finalState.finalResponse;

      const allowTts = params.enableTts !== false;
      const audio =
        allowTts && !finalState.needsHuman && this.shouldGenerateTts(responseText)
          ? await this.generateTts(responseText)
          : null;

      await this.chatsService.append(chat._id, 'assistant', responseText, {
        intent: finalState.intent,
        needsHuman: finalState.needsHuman,
        ...(audio
          ? {
              audio: {
                mime: audio.mime,
                base64: audio.base64,
              },
            }
          : {}),
      });

      await this.chatsService.syncAgentState(chat._id, {
        intent: finalState.intent,
        leadStatus: finalState.leadStatus,
        supportStatus: finalState.supportStatus,
        queueStatus: finalState.queueStatus,
        needsHuman: finalState.needsHuman,
        handoffReason: finalState.handoffReason,
      });
      await this.chatsService.saveGraphState(chat._id, finalState as any);

      if (finalState.needsHuman) {
        this.logger.debug({ event: 'agent.chat.mark_needs_human', sessionId, reason: finalState.handoffReason });
        await this.chatsService.markNeedsHuman(chat._id, finalState.handoffReason);
      }

      const delayEnabled = this.constants.responseDelayEnabled && params.source !== 'messenger';
      if (delayEnabled) {
        const baseMs = this.constants.responseDelayBaseMs!;
        const charsPerSec = this.constants.responseDelayCharsPerSec!;
        const minMs = this.constants.responseDelayMinMs!;
        const maxMs = this.constants.responseDelayMaxMs!;

        const content = String(responseText ?? '');
        const computed = baseMs + Math.round((content.length / charsPerSec) * 1000);
        const clamped = Math.max(minMs, maxMs > 0 ? Math.min(maxMs, computed) : computed);
        await this.sleep(clamped);
      }

      return {
        chatId: sessionId,
        response: responseText,
        ...(audio ? { audio } : {}),
      };
    });
  }
}
