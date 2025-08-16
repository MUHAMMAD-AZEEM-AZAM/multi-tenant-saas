import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { JwtService } from '../services/jwt.service';
import { PrismaService } from '@/common/database/prisma.service';
import { CustomLogger } from '@/common/logging/logger.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * JWT Authentication Guard
 * Protects routes by validating JWT tokens and setting user context
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
    private readonly logger: CustomLogger,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      this.logger.warn('No token provided', {
        type: 'auth_guard_no_token',
        path: request.path,
        method: request.method,
      });
      throw new UnauthorizedException('No token provided');
    }

    try {
      // Verify and decode token
      const payload = await this.jwtService.verifyAccessToken(token);

      // Validate user still exists and is active
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          memberships: {
            where: { tenantId: payload.tenantId },
            include: {
              tenant: true,
            },
          },
        },
      });

      if (!user) {
        this.logger.warn('User not found for token', {
          type: 'auth_guard_user_not_found',
          userId: payload.sub,
        });
        throw new UnauthorizedException('User not found');
      }

      // Check if user is active
      if (user.status !== 'ACTIVE') {
        this.logger.warn('Inactive user attempted access', {
          type: 'auth_guard_inactive_user',
          userId: user.id,
          status: user.status,
        });
        throw new UnauthorizedException('Account is inactive');
      }

      // Skip token version check for now (tokenVersion field not in schema)
      // TODO: Add tokenVersion field to User model for proper token invalidation

      // Check if user has access to the tenant
      const membership = user.memberships.find(m => m.tenantId === payload.tenantId);
      if (!membership) {
        this.logger.warn('User has no access to tenant', {
          type: 'auth_guard_no_tenant_access',
          userId: user.id,
          tenantId: payload.tenantId,
        });
        throw new UnauthorizedException('No access to tenant');
      }

      // Check if tenant is active
      if (membership.tenant.status !== 'ACTIVE') {
        this.logger.warn('Inactive tenant access attempt', {
          type: 'auth_guard_inactive_tenant',
          tenantId: membership.tenant.id,
          status: membership.tenant.status,
        });
        throw new UnauthorizedException('Tenant is inactive');
      }

      // Set user context on request
      request.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        status: user.status,
        role: 'USER', // Default role for now since membership.role doesn't exist in schema
        tenantId: membership.tenant.id,
        tenantSlug: membership.tenant.slug,
        permissions: payload.permissions || [],
      };

      this.logger.debug('Authentication successful', {
        type: 'auth_guard_success',
        userId: user.id,
        tenantId: membership.tenant.id,
        role: 'USER',
      });

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      this.logger.error('Authentication error: ' + (error as Error).message);

      throw new UnauthorizedException('Invalid token');
    }
  }

  /**
   * Extract token from Authorization header
   */
  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined;
    }
    return authHeader.slice(7);
  }
}
