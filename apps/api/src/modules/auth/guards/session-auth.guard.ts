import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SessionService, SessionData } from '../services/session.service';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Session authentication guard for web clients
 * Validates session-based authentication using Redis sessions
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly sessionService: SessionService,
    private readonly reflector: Reflector,
    private readonly logger: CustomLogger,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.get<boolean>('isPublic', context.getHandler());
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    
    try {
      // Extract session ID from cookie or header
      const sessionId = this.extractSessionId(request);
      
      if (!sessionId) {
        throw new UnauthorizedException('No session found');
      }

      // Validate session
      const sessionData = await this.sessionService.validateSession(sessionId);

      // Attach session data to request
      request.user = {
        id: sessionData.userId,
        email: sessionData.email,
        firstName: '', // Default values for session user
        lastName: '',
        status: 'ACTIVE',
        tenantId: sessionData.tenantId,
        tenantSlug: '',
        role: sessionData.role,
        permissions: sessionData.permissions,
        sessionId,
      };

      // Update tenant context for database queries (extend request type)
      (request as any).tenantId = sessionData.tenantId;

      this.logger.debug('Session authentication successful', {
        type: 'session_auth_success',
        userId: sessionData.userId,
        tenantId: sessionData.tenantId,
        sessionId,
      });

      return true;
    } catch (error) {
      this.logger.warn('Session authentication failed', {
        type: 'session_auth_failed',
        error: (error as Error).message,
        userAgent: request.headers['user-agent'],
        ip: this.getClientIP(request),
      });

      throw new UnauthorizedException('Invalid or expired session');
    }
  }

  /**
   * Extract session ID from request
   */
  private extractSessionId(request: Request): string | null {
    // Try to get from cookie first (preferred for web)
    const cookieSessionId = request.cookies?.sessionId;
    if (cookieSessionId) {
      return cookieSessionId;
    }

    // Try to get from Authorization header as fallback
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Session ')) {
      return authHeader.substring(8); // Remove 'Session ' prefix
    }

    // Try from custom header
    const headerSessionId = request.headers['x-session-id'] as string;
    if (headerSessionId) {
      return headerSessionId;
    }

    return null;
  }

  /**
   * Get client IP address
   */
  private getClientIP(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.headers['x-real-ip'] as string ||
      request.connection.remoteAddress ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }
}
