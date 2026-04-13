import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { ConstantsService } from '../constants/constants.service';

type AuthTokenPayload = {
  sub: string;
  exp: number;
};

export type AuthenticatedUser = {
  username: string;
};

@Injectable()
export class AuthService {
  constructor(private readonly constants: ConstantsService) {}

  login(username: string, password: string) {
    const adminUser = this.constants.adminUser;
    const adminPass = this.constants.adminPass;

    const isValidUser = username === adminUser;
    const isValidPassword =
      Buffer.byteLength(password) === Buffer.byteLength(adminPass) &&
      timingSafeEqual(Buffer.from(password), Buffer.from(adminPass));

    if (!isValidUser || !isValidPassword) {
      throw new UnauthorizedException('Credenciales invalidas');
    }

    const expiresInSeconds = this.getTokenTtlSeconds();
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

    return {
      accessToken: this.signToken({
        sub: adminUser,
        exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
      }),
      tokenType: 'Bearer',
      expiresAt,
      user: {
        username: adminUser,
      },
    };
  }

  validateAccessToken(token: string): AuthenticatedUser {
    const payload = this.decodeAndVerifyToken(token);

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Token expirado');
    }

    return {
      username: payload.sub,
    };
  }

  private signToken(payload: AuthTokenPayload) {
    const encodedPayload = this.toBase64Url(JSON.stringify(payload));
    const signature = this.signValue(encodedPayload);
    return `${encodedPayload}.${signature}`;
  }

  private decodeAndVerifyToken(token: string) {
    const [encodedPayload, signature] = token.split('.');

    if (!encodedPayload || !signature) {
      throw new UnauthorizedException('Token invalido');
    }

    const expectedSignature = this.signValue(encodedPayload);
    const isSignatureValid =
      Buffer.byteLength(signature) === Buffer.byteLength(expectedSignature) &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));

    if (!isSignatureValid) {
      throw new UnauthorizedException('Firma de token invalida');
    }

    let payload: Partial<AuthTokenPayload>;

    try {
      const payloadString = Buffer.from(encodedPayload, 'base64url').toString('utf8');
      payload = JSON.parse(payloadString) as Partial<AuthTokenPayload>;
    } catch {
      throw new UnauthorizedException('Payload de token invalido');
    }

    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
      throw new UnauthorizedException('Payload de token invalido');
    }

    return payload as AuthTokenPayload;
  }

  private signValue(value: string) {
    return createHmac('sha256', this.constants.authTokenSecret)
      .update(value)
      .digest('base64url');
  }

  private getTokenTtlSeconds() {
    return this.constants.authTokenTtlSeconds;
  }

  private toBase64Url(value: string) {
    return Buffer.from(value, 'utf8').toString('base64url');
  }
}
