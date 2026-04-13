import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type SaleDocument = HydratedDocument<Sale>;

@Schema({ _id: false })
export class SaleItem {
  @Prop({ required: true })
  productSku!: string;

  @Prop({ required: true })
  quantity!: number;

  @Prop({ required: true })
  unitPrice!: number;
}

@Schema({ timestamps: true, collection: 'sales' })
export class Sale {
  @Prop({ required: true })
  orderNumber!: string;

  @Prop({ required: true, index: true })
  chatId!: string;

  @Prop()
  customerName?: string;

  @Prop()
  address?: string;

  @Prop({ type: [SaleItem], required: true })
  items!: SaleItem[];

  @Prop({ required: true })
  total!: number;

  @Prop({ required: true })
  currency!: string;

  @Prop({ required: true, index: true })
  status!:
    | 'created'
    | 'confirmed'
    | 'packed'
    | 'shipped'
    | 'delivered'
    | 'cancelled';
}

export const SaleSchema = SchemaFactory.createForClass(Sale);

SaleSchema.index({ chatId: 1, createdAt: -1 });
SaleSchema.index({ orderNumber: 1 }, { unique: true });
