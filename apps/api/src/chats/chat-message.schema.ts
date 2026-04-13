import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { Types } from 'mongoose';

export type ChatMessageDocument = HydratedDocument<ChatMessage>;

export type ChatMessageRole = 'user' | 'assistant' | 'system';

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'chat_messages' })
export class ChatMessage {
  @Prop({ type: Types.ObjectId, required: true, index: true, ref: 'Chat' })
  chatId!: Types.ObjectId;

  @Prop({ required: true, index: true })
  role!: ChatMessageRole;

  @Prop({ required: true })
  content!: string;

  @Prop({ type: Object })
  meta?: Record<string, any>;
}

export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessage);

ChatMessageSchema.index({ chatId: 1, createdAt: -1 });
ChatMessageSchema.index({ chatId: 1, role: 1, createdAt: -1 });
