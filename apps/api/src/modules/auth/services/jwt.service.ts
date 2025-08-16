import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CustomLogger } from '@/common/logging/logger.service';
import { TokenPair } from '../dto/auth.dto';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  tenantId?: string;
  role?: string;
  status?: string;
  permissions?: string[];
  iat?: number;
  exp?: number;
}

/**
 * Minimal JWT service - working version
 */
@Injectable()
export class JwtService {
  constructor(
    private readonly nestJwtService: NestJwtService,
    private readonly configService: ConfigService,
    private readonly logger: CustomLogger,
  ) {}

  /**
   * Generate token pair - simplified
   */
  async generateTokenPair(
    userId: string,
    email: string,
    tenantId: string,
    role: string,
    status: string,
    permissions: string[],
  ): Promise<TokenPair> {
    const payload: AccessTokenPayload = {
      sub: userId,
      email,
      tenantId,
      role,
      status,
      permissions,
    };

    // Generate mock tokens for now
    const accessToken = this.nestJwtService.sign(payload, {
      expiresIn: '15m',
    });

    const refreshToken = this.nestJwtService.sign(
      { sub: userId, tokenType: 'refresh' },
      { expiresIn: '7d' }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 minutes
    };
  }

  /**
   * Verify access token - simplified
   */
  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      return this.nestJwtService.verify(token);
    } catch (error) {
      this.logger.warn('Invalid access token', { error: (error as Error).message });
      throw new Error('Invalid token');
    }
  }

  /**
   * Verify refresh token - simplified
   */
  async verifyRefreshToken(token: string): Promise<any> {
    try {
      return this.nestJwtService.verify(token);
    } catch (error) {
      this.logger.warn('Invalid refresh token', { error: (error as Error).message });
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Generate password reset token - simplified
   */
  async generatePasswordResetToken(userId: string, email: string): Promise<string> {
    return this.nestJwtService.sign(
      { userId, email, type: 'password_reset' },
      { expiresIn: '1h' }
    );
  }

  /**
   * Generate email verification token - simplified
   */
  async generateEmailVerificationToken(userId: string, email: string): Promise<string> {
    return this.nestJwtService.sign(
      { userId, email, type: 'email_verification' },
      { expiresIn: '24h' }
    );
  }

  /**
   * Verify password reset token - simplified
   */
  async verifyPasswordResetToken(token: string): Promise<any> {
    try {
      const payload = this.nestJwtService.verify(token);
      if (payload.type !== 'password_reset') {
        throw new Error('Invalid token type');
      }
      return payload;
    } catch (error) {
      this.logger.warn('Invalid password reset token', { error: (error as Error).message });
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Verify email verification token - simplified
   */
  async verifyEmailVerificationToken(token: string): Promise<any> {
    try {
      const payload = this.nestJwtService.verify(token);
      if (payload.type !== 'email_verification') {
        throw new Error('Invalid token type');
      }
      return payload;
    } catch (error) {
      this.logger.warn('Invalid email verification token', { error: (error as Error).message });
      throw new Error('Invalid or expired token');
    }
  }
}
