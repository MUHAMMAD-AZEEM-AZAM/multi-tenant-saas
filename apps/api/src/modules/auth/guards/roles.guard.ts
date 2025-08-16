import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { CurrentUserData } from '../decorators/current-user.decorator';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Roles guard
 * Enforces role-based access control
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly logger: CustomLogger,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true; // No roles required
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as CurrentUserData;

    if (!user) {
      this.logger.warn('Roles guard called without authenticated user', {
        type: 'roles_guard_no_user',
        requiredRoles,
      });
      throw new ForbiddenException('Authentication required');
    }

    const hasRole = requiredRoles.some(role => user.role === role);

    if (!hasRole) {
      this.logger.warn('User lacks required role', {
        type: 'roles_guard_insufficient_role',
        userId: user.id,
        userRole: user.role,
        requiredRoles,
      });
      throw new ForbiddenException('Insufficient role permissions');
    }

    this.logger.debug('Role check passed', {
      type: 'roles_guard_success',
      userId: user.id,
      userRole: user.role,
      requiredRoles,
    });

    return true;
  }
}
