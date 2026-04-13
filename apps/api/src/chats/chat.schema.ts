import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { Schema as MongooseSchema } from 'mongoose';

export type ChatDocument = HydratedDocument<Chat>;

export type ChatStatus = 'open' | 'handoff_pending' | 'handed_off' | 'closed';
export type ChatIntent = 'sales' | 'support' | 'human' | 'unknown';
export type ChatLeadStatus =
  | 'nuevo'
  | 'contactado'
  | 'intermedio'
  | 'listo_para_comprar'
  | 'cerrado';
export type ChatSupportStatus =
  | 'sin_soporte'
  | 'consulta_simple'
  | 'reclamo_abierto'
  | 'reclamo_en_revision'
  | 'resuelto';
export type ChatQueueStatus =
  | 'normal'
  | 'prioridad_venta'
  | 'prioridad_reclamo';

@Schema({ _id: false })
export class ChatGraphState {
  @Prop({ required: true })
  version!: number;

  @Prop({ required: true })
  updatedAt!: Date;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  state!: Record<string, any>;
}

@Schema({ timestamps: true, collection: 'chats' })
export class Chat {
  @Prop({ required: true })
  externalChatId!: string;

  @Prop()
  source?: string;

  @Prop()
  messengerContactId?: string;

  @Prop({ required: true })
  status!: ChatStatus;

  @Prop({ required: true })
  leadStatus!: ChatLeadStatus;

  @Prop({ required: true })
  supportStatus!: ChatSupportStatus;

  @Prop({ required: true })
  queueStatus!: ChatQueueStatus;

  @Prop({ required: true })
  intentLast!: ChatIntent;

  @Prop({ required: true })
  needsHuman!: boolean;

  @Prop()
  handoffReason?: string;

  @Prop()
  lastUserMessageAt?: Date;

  @Prop({ type: ChatGraphState })
  graph?: ChatGraphState;
}

export const ChatSchema = SchemaFactory.createForClass(Chat);

ChatSchema.index({ externalChatId: 1 }, { unique: true });
ChatSchema.index({ status: 1 });
ChatSchema.index({ leadStatus: 1 });
ChatSchema.index({ supportStatus: 1 });
ChatSchema.index({ queueStatus: 1 });
ChatSchema.index({ updatedAt: -1 });
