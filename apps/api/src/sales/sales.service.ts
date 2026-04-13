import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Sale, type SaleDocument } from './sale.schema';
import { createLogger } from '../logger';

@Injectable()
export class SalesService implements OnModuleInit {
  private readonly logger = createLogger(SalesService.name);
  private resetRunning = false;

  constructor(
    @InjectModel(Sale.name)
    private readonly saleModel: Model<SaleDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.saleModel.countDocuments();
    if (count > 0) {
      await this.backfillSales();
      return;
    }

    this.logger.debug({ event: 'sale.seed.start' });

    await this.saleModel.insertMany([
      {
        orderNumber: 'ORD-1001',
        chatId: 'seed-chat-1',
        customerName: 'Juan Perez',
        address: 'Av. Demo 123',
        currency: 'USD',
        status: 'shipped',
        items: [
          {
            productSku: 'IPHONE-15',
            quantity: 1,
            unitPrice: 750,
          },
        ],
        total: 750,
      },
      {
        orderNumber: 'ORD-1002',
        chatId: 'seed-chat-2',
        customerName: 'Maria Gomez',
        address: 'Calle Falsa 456',
        currency: 'USD',
        status: 'delivered',
        items: [
          {
            productSku: 'IPHONE-18-PRO',
            quantity: 1,
            unitPrice: 1200,
          },
        ],
        total: 1200,
      },
      {
        orderNumber: 'ORD-1003',
        chatId: 'seed-chat-3',
        customerName: 'Lucia Fernandez',
        address: 'Boulevard Central 890',
        currency: 'USD',
        status: 'created',
        items: [
          {
            productSku: 'IPHONE-17-PLUS',
            quantity: 1,
            unitPrice: 950,
          },
        ],
        total: 950,
      },
    ]);

    this.logger.debug({ event: 'sale.seed.done' });
  }

  async resetDemoData() {
    if (this.resetRunning) {
      this.logger.warn({ event: 'sale.reset.skip', reason: 'already_running' });
      return;
    }

    this.resetRunning = true;
    this.logger.debug({ event: 'sale.reset.start' });
    try {
      await this.saleModel.deleteMany({});
      await this.onModuleInit();
      this.logger.debug({ event: 'sale.reset.done' });
    } finally {
      this.resetRunning = false;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyReset() {
    await this.resetDemoData();
  }

  private async backfillSales() {
    const sales = await this.saleModel.find().lean();

    await Promise.all(
      sales.map(async (sale, index) => {
        const patch: Record<string, any> = {};

        if (!sale.orderNumber) {
          patch.orderNumber = `ORD-${String(1001 + index).padStart(4, '0')}`;
        }

        const normalizedItems = (sale.items ?? []).map((item) => {
          if (item.productSku === 'IPHONE-15-128') {
            return { ...item, productSku: 'IPHONE-15', unitPrice: 750 };
          }

          if (item.productSku === 'IPHONE-15-PRO-128') {
            return { ...item, productSku: 'IPHONE-15-PRO', unitPrice: 950 };
          }

          return item;
        });

        if (JSON.stringify(normalizedItems) !== JSON.stringify(sale.items ?? [])) {
          patch.items = normalizedItems;
          patch.total = normalizedItems.reduce(
            (acc, item) => acc + item.quantity * item.unitPrice,
            0,
          );
        }

        if (Object.keys(patch).length) {
          await this.saleModel.updateOne({ _id: sale._id }, { $set: patch });
        }
      }),
    );
  }

  private async getNextOrderNumber() {
    const latest = await this.saleModel
      .findOne({})
      .sort({ createdAt: -1, orderNumber: -1 })
      .select({ orderNumber: 1 })
      .lean<{ orderNumber?: string } | null>();

    const previousNumber = latest?.orderNumber
      ? Number(latest.orderNumber.replace(/^ORD-/i, ''))
      : 1000;

    const nextNumber = Number.isFinite(previousNumber) ? previousNumber + 1 : 1001;
    return `ORD-${String(nextNumber).padStart(4, '0')}`;
  }

  async create(input: Omit<Sale, keyof { _id: any } | 'orderNumber'> & { orderNumber?: string }) {
    const orderNumber = input.orderNumber?.trim().toUpperCase() || (await this.getNextOrderNumber());
    const created = await this.saleModel.create({
      ...input,
      orderNumber,
    } as any);
    this.logger.debug({
      event: 'sale.created',
      id: String(created._id),
      chatId: (input as any)?.chatId ?? null,
      orderNumber,
    });
    return created.toObject();
  }

  async list(status?: Sale['status']) {
    const query = status ? { status } : {};
    return this.saleModel.find(query).sort({ createdAt: -1 }).lean();
  }

  async getById(id: string) {
    return this.saleModel.findById(id).lean();
  }

  async getByOrderNumber(orderNumber: string) {
    return this.saleModel.findOne({ orderNumber: orderNumber.trim().toUpperCase() }).lean();
  }

  async getLatestByChatId(chatId: string) {
    return this.saleModel.findOne({ chatId }).sort({ createdAt: -1 }).lean();
  }
}
