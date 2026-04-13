import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { createLogger } from '../logger';
import { SupportCase, type SupportCaseDocument } from './support-case.schema';

@Injectable()
export class SupportService implements OnModuleInit {
  private readonly logger = createLogger(SupportService.name);
  private resetRunning = false;

  constructor(
    @InjectModel(SupportCase.name)
    private readonly supportCaseModel: Model<SupportCaseDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.supportCaseModel.countDocuments();
    if (count > 0) return;
  }

  async resetDemoData() {
    if (this.resetRunning) {
      this.logger.warn({ event: 'support.reset.skip', reason: 'already_running' });
      return;
    }

    this.resetRunning = true;
    this.logger.debug({ event: 'support.reset.start' });
    try {
      await this.supportCaseModel.deleteMany({});
      this.logger.debug({ event: 'support.reset.done' });
    } finally {
      this.resetRunning = false;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyReset() {
    await this.resetDemoData();
  }

  private async getNextCaseNumber() {
    const latest = await this.supportCaseModel
      .findOne({})
      .sort({ createdAt: -1, caseNumber: -1 })
      .select({ caseNumber: 1 })
      .lean<{ caseNumber?: string } | null>();

    const previousNumber = latest?.caseNumber
      ? Number(latest.caseNumber.replace(/^CLM-/i, ''))
      : 2000;

    const nextNumber = Number.isFinite(previousNumber) ? previousNumber + 1 : 2001;
    return `CLM-${String(nextNumber).padStart(4, '0')}`;
  }

  async getOpenClaimByOrderNumber(orderNumber: string) {
    return this.supportCaseModel
      .findOne({
        orderNumber: orderNumber.trim().toUpperCase(),
        status: { $in: ['open', 'in_review'] },
      })
      .sort({ createdAt: -1 })
      .lean();
  }

  async list(status?: SupportCase['status']) {
    const query = status ? { status } : {};
    return this.supportCaseModel.find(query).sort({ createdAt: -1 }).lean();
  }

  async createOrReuseClaim(input: {
    chatId: string;
    orderNumber: string;
    saleId: string;
    summary: string;
    customerName?: string;
  }) {
    const existing = await this.getOpenClaimByOrderNumber(input.orderNumber);
    if (existing) {
      return existing;
    }

    const caseNumber = await this.getNextCaseNumber();
    const created = await this.supportCaseModel.create({
      caseNumber,
      chatId: input.chatId,
      orderNumber: input.orderNumber.trim().toUpperCase(),
      saleId: new Types.ObjectId(input.saleId),
      status: 'open',
      requiresHuman: true,
      summary: input.summary,
      customerName: input.customerName,
    } as any);

    this.logger.debug({
      event: 'support.claim.created',
      id: String(created._id),
      caseNumber,
      orderNumber: input.orderNumber,
    });

    return created.toObject();
  }
}
