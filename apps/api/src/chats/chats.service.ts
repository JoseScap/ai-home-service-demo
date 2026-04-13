import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Chat,
  type ChatDocument,
  type ChatLeadStatus,
  type ChatQueueStatus,
  type ChatStatus,
  type ChatSupportStatus,
} from './chat.schema';
import {
  ChatMessage,
  type ChatMessageDocument,
  type ChatMessageRole,
} from './chat-message.schema';
import { createLogger } from '../logger';
import crypto from 'crypto';

@Injectable()
export class ChatsService {
  private readonly logger = createLogger(ChatsService.name);
  private resetRunning = false;

  constructor(
    @InjectModel(Chat.name) private readonly chatModel: Model<ChatDocument>,
    @InjectModel(ChatMessage.name)
    private readonly chatMessageModel: Model<ChatMessageDocument>,
  ) {}

  async resetDemoData() {
    if (this.resetRunning) {
      this.logger.warn({ event: 'chat.reset.skip', reason: 'already_running' });
      return;
    }

    this.resetRunning = true;
    this.logger.debug({ event: 'chat.reset.start' });
    try {
      await this.chatMessageModel.deleteMany({});
      await this.chatModel.deleteMany({});
      this.logger.debug({ event: 'chat.reset.done' });
    } finally {
      this.resetRunning = false;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyReset() {
    await this.resetDemoData();
  }

  async getOrCreateByExternalChatId(
    externalChatId: string,
    source?: string,
    messengerContactId?: string,
  ) {
    const existing = await this.chatModel.findOne({ externalChatId }).lean();
    if (existing) {
      const $set: Record<string, any> = {};
      if (source && !existing.source) $set.source = source;
      if (messengerContactId && !existing.messengerContactId) {
        $set.messengerContactId = messengerContactId;
      }
      if (!existing.supportStatus) {
        $set.supportStatus = 'sin_soporte' satisfies ChatSupportStatus;
      }
      if (!existing.queueStatus) {
        $set.queueStatus = 'normal' satisfies ChatQueueStatus;
      }
      if (Object.keys($set).length) {
        await this.chatModel.updateOne({ _id: (existing as any)._id }, { $set });
      }
      return existing;
    }

    const created = await this.chatModel.create({
      externalChatId,
      ...(source ? { source } : {}),
      ...(messengerContactId ? { messengerContactId } : {}),
      status: 'open' satisfies ChatStatus,
      leadStatus: 'nuevo' satisfies ChatLeadStatus,
      supportStatus: 'sin_soporte' satisfies ChatSupportStatus,
      queueStatus: 'normal' satisfies ChatQueueStatus,
      intentLast: 'unknown',
      needsHuman: false,
    });

    this.logger.debug({ event: 'chat.created', externalChatId, chatId: String(created._id) });

    return created.toObject();
  }

  async createEmpty(source = 'simulator') {
    const externalChatId = crypto.randomUUID();
    const created = await this.chatModel.create({
      externalChatId,
      source,
      status: 'open' satisfies ChatStatus,
      leadStatus: 'nuevo' satisfies ChatLeadStatus,
      supportStatus: 'sin_soporte' satisfies ChatSupportStatus,
      queueStatus: 'normal' satisfies ChatQueueStatus,
      intentLast: 'unknown',
      needsHuman: false,
    });

    this.logger.debug({ event: 'chat.created.empty', externalChatId, chatId: String(created._id) });

    return created.toObject();
  }

  async getGraphState(chatId: string | Types.ObjectId) {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;
    const chat = await this.chatModel.findById(_id).lean();
    return chat?.graph;
  }

  async saveGraphState(
    chatId: string | Types.ObjectId,
    state: Record<string, any>,
  ): Promise<{ version: number; updatedAt: Date }> {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;
    const now = new Date();

    const current = await this.chatModel
      .findById(_id)
      .select({ graph: 1 })
      .lean();

    const nextVersion = (current?.graph?.version ?? 0) + 1;

    await this.chatModel.updateOne(
      { _id },
      {
        $set: {
          graph: {
            version: nextVersion,
            updatedAt: now,
            state,
          },
        },
      },
    );

    return {
      version: nextVersion,
      updatedAt: now,
    };
  }

  async setStatus(chatId: string | Types.ObjectId, status: ChatStatus) {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;
    await this.chatModel.updateOne({ _id }, { $set: { status } });
  }

  async setLeadStatus(chatId: string | Types.ObjectId, leadStatus: ChatLeadStatus) {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;
    await this.chatModel.updateOne({ _id }, { $set: { leadStatus } });
  }

  async syncAgentState(
    chatId: string | Types.ObjectId,
    input: {
      intent: Chat['intentLast'];
      leadStatus?: ChatLeadStatus;
      supportStatus?: ChatSupportStatus;
      queueStatus?: ChatQueueStatus;
      needsHuman: boolean;
      handoffReason?: string;
    },
  ) {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;

    const patch: Record<string, any> = {
      intentLast: input.intent,
      needsHuman: input.needsHuman,
      status: input.needsHuman ? ('handoff_pending' satisfies ChatStatus) : ('open' satisfies ChatStatus),
    };

    if (input.leadStatus) {
      patch.leadStatus = input.leadStatus;
    }

    if (input.supportStatus) {
      patch.supportStatus = input.supportStatus;
    }

    if (input.queueStatus) {
      patch.queueStatus = input.queueStatus;
    }

    if (input.handoffReason) {
      patch.handoffReason = input.handoffReason;
    } else if (!input.needsHuman) {
      patch.handoffReason = undefined;
    }

    if (input.leadStatus === 'cerrado') {
      patch.status = 'closed' satisfies ChatStatus;
      patch.needsHuman = false;
      patch.queueStatus = 'normal' satisfies ChatQueueStatus;
    }

    await this.chatModel.updateOne({ _id }, { $set: patch });
  }

  async updateLeadStatusByExternalChatId(
    externalChatId: string,
    leadStatus: ChatLeadStatus,
  ) {
    const chat = await this.chatModel.findOne({ externalChatId }).lean<any>();
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    const patch: Record<string, any> = { leadStatus };
    if (leadStatus === 'cerrado') {
      patch.status = 'closed' satisfies ChatStatus;
      patch.needsHuman = false;
      patch.queueStatus = 'normal' satisfies ChatQueueStatus;
      if (chat.supportStatus === 'reclamo_abierto' || chat.supportStatus === 'reclamo_en_revision') {
        patch.supportStatus = 'resuelto' satisfies ChatSupportStatus;
      }
    }

    await this.chatModel.updateOne({ _id: chat._id }, { $set: patch });
    return this.getConversationByExternalChatId(externalChatId);
  }

  async markNeedsHuman(
    chatId: string | Types.ObjectId,
    reason?: string,
  ): Promise<void> {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;

    await this.chatModel.updateOne(
      { _id },
      {
        $set: {
          needsHuman: true,
          status: 'handoff_pending' satisfies ChatStatus,
          ...(reason ? { handoffReason: reason } : {}),
        },
      },
    );

    this.logger.debug({ event: 'chat.mark_needs_human', chatId: String(_id), reason: reason ?? null });
  }

  async append(
    chatId: string | Types.ObjectId,
    role: ChatMessageRole,
    content: string,
    meta?: Record<string, any>,
  ): Promise<void> {
    const _chatId =
      typeof chatId === 'string' ? (chatId as any) : (chatId as Types.ObjectId);

    if (role === 'user') {
      await this.chatModel.updateOne(
        { _id: _chatId },
        {
          $set: {
            lastUserMessageAt: new Date(),
          },
        },
      );
    }

    await this.chatMessageModel.create({
      chatId: _chatId,
      role,
      content,
      ...(meta ? { meta } : {}),
    });

    this.logger.debug({ event: 'chat.message.append', chatId: String(_chatId), role });
  }

  async setIntentLast(
    chatId: string | Types.ObjectId,
    intent: Chat['intentLast'],
  ): Promise<void> {
    const _id = typeof chatId === 'string' ? (chatId as any) : chatId;
    await this.chatModel.updateOne(
      { _id },
      {
        $set: {
          intentLast: intent,
        },
      },
    );
  }

  async listRecent(chatId: string | Types.ObjectId, limit = 20) {
    const _chatId =
      typeof chatId === 'string' ? (chatId as any) : (chatId as Types.ObjectId);

    const messages = await this.chatMessageModel
      .find({ chatId: _chatId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return messages.reverse();
  }

  async listInbox(
    limit = 100,
    leadStatus?: ChatLeadStatus,
    queueStatus?: ChatQueueStatus,
    supportStatus?: ChatSupportStatus,
  ) {
    const query: Record<string, any> = {};
    if (leadStatus) query.leadStatus = leadStatus;
    if (queueStatus) query.queueStatus = queueStatus;
    if (supportStatus) query.supportStatus = supportStatus;
    const chats = await this.chatModel.find(query).sort({ updatedAt: -1 }).limit(limit).lean();

    const items = await Promise.all(
      chats.map(async (chat: any) => {
        const lastMessage = await this.chatMessageModel
          .findOne({ chatId: chat._id })
          .sort({ createdAt: -1 })
          .lean<any>();

        const messageCount = await this.chatMessageModel.countDocuments({ chatId: chat._id });

        return {
          id: String(chat._id),
          externalChatId: String(chat.externalChatId),
          source: chat.source ?? 'simulator',
          status: chat.status,
          leadStatus: chat.leadStatus ?? 'nuevo',
          supportStatus: chat.supportStatus ?? 'sin_soporte',
          queueStatus: chat.queueStatus ?? 'normal',
          intentLast: chat.intentLast,
          needsHuman: chat.needsHuman,
          handoffReason: chat.handoffReason,
          updatedAt: (chat as any).updatedAt,
          lastUserMessageAt: (chat as any).lastUserMessageAt,
          messageCount,
          lastMessage: lastMessage
            ? {
                role: lastMessage.role,
                content: lastMessage.content,
                createdAt: (lastMessage as any).createdAt,
              }
            : null,
        };
      }),
    );

    return items;
  }

  async getConversationByExternalChatId(externalChatId: string) {
    const chat = await this.chatModel.findOne({ externalChatId }).lean<any>();
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    const messages = await this.chatMessageModel
      .find({ chatId: chat._id })
      .sort({ createdAt: 1 })
      .lean();

    return {
      id: String(chat._id),
      externalChatId: String(chat.externalChatId),
      source: chat.source ?? 'simulator',
      status: chat.status,
      leadStatus: chat.leadStatus ?? 'nuevo',
      supportStatus: chat.supportStatus ?? 'sin_soporte',
      queueStatus: chat.queueStatus ?? 'normal',
      intentLast: chat.intentLast,
      needsHuman: chat.needsHuman,
      handoffReason: chat.handoffReason,
      updatedAt: (chat as any).updatedAt,
      lastUserMessageAt: (chat as any).lastUserMessageAt,
      messages: messages.map((message: any) => ({
        id: String(message._id),
        role: message.role,
        content: message.content,
        createdAt: message.createdAt,
        meta: message.meta ?? null,
      })),
    };
  }
}
