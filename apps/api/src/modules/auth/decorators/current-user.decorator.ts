import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { UserStatus } from '@prisma/client';

export interface CurrentUserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  role: string; // Use string instead of UserRole enum
  tenantId: string;
  tenantSlug: string;
  permissions: string[];
  sessionId?: string; // Add optional sessionId for session management
}

/**
 * Current user decorator
 * Extracts authenticated user data from request context
 */
export const CurrentUser = createParamDecorator(
  (data: keyof CurrentUserData | undefined, ctx: ExecutionContext): CurrentUserData | any => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request.user as CurrentUserData;

    return data ? user?.[data] : user;
  },
);
