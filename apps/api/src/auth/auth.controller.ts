import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(
    @Body()
    body?: {
      username?: string;
      user?: string;
      password?: string;
    },
  ) {
    const username = body?.username ?? body?.user;
    const password = body?.password;

    if (!username || !password) {
      throw new UnauthorizedException('Usuario y password son requeridos');
    }

    return this.authService.login(username, password);
  }

  @Get('validate')
  @UseGuards(AuthGuard)
  validate(@Req() request: Request & { user?: { username: string } }) {
    return {
      valid: true,
      user: request.user,
    };
  }
}
