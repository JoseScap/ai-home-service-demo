import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type HydratedDocument } from 'mongoose';

export type SupportCaseDocument = HydratedDocument<SupportCase>;

@Schema({ timestamps: true, collection: 'support_cases' })
export class SupportCase {
  @Prop({ required: true, unique: true, index: true })
  caseNumber!: string;

  @Prop({ required: true, index: true })
  chatId!: string;

  @Prop({ required: true, index: true })
  orderNumber!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  saleId!: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  status!: 'open' | 'in_review' | 'resolved';

  @Prop({ required: true })
  requiresHuman!: boolean;

  @Prop({ required: true })
  summary!: string;

  @Prop()
  customerName?: string;
}

export const SupportCaseSchema = SchemaFactory.createForClass(SupportCase);

SupportCaseSchema.index({ orderNumber: 1, status: 1 });
