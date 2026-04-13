import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { SupportService } from './support.service';
import { SupportCase } from './support-case.schema';

@Controller('support/cases')
@UseGuards(AuthGuard)
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get()
  async list(@Query('status') status?: SupportCase['status']) {
    return this.supportService.list(status);
  }
}
