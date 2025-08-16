import { SetMetadata } from '@nestjs/common';

// Define role constants since UserRole enum doesn't exist in Prisma schema
export const USER_ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN', 
  USER: 'USER',
  VIEWER: 'VIEWER',
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

/**
 * Roles decorator
 * Specify required roles for route access
 */
export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
