import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { TenantContext } from '../dto/tenant.dto';

/**
 * Current tenant decorator
 * Extracts tenant context from request
 * Following NestJS rules: clean, type-safe, single responsibility
 */

/**
 * Extract tenant data from request context
 */
export const CurrentTenant = createParamDecorator(
  (data: keyof TenantContext | undefined, ctx: ExecutionContext): TenantContext | any => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const tenant = (request as any).tenant as TenantContext;

    if (!tenant) {
      return null;
    }

    // If specific property is requested, return that property
    if (data) {
      return tenant[data];
    }

    // Return full tenant context
    return tenant;
  },
);

/**
 * Require tenant context (throw error if not available)
 */
export const RequireTenant = createParamDecorator(
  (data: keyof TenantContext | undefined, ctx: ExecutionContext): TenantContext | any => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const tenant = (request as any).tenant as TenantContext;

    if (!tenant) {
      throw new Error('Tenant context is required but not available');
    }

    // If specific property is requested, return that property
    if (data) {
      return tenant[data];
    }

    // Return full tenant context
    return tenant;
  },
);

/**
 * Get tenant ID specifically
 */
export const TenantId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const tenant = (request as any).tenant as TenantContext;

    return tenant?.id || null;
  },
);

/**
 * Get tenant slug specifically
 */
export const TenantSlug = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const tenant = (request as any).tenant as TenantContext;

    return tenant?.slug || null;
  },
);

/**
 * Require tenant ID (throw error if not available)
 */
export const RequireTenantId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const tenant = (request as any).tenant as TenantContext;

    if (!tenant?.id) {
      throw new Error('Tenant ID is required but not available');
    }

    return tenant.id;
  },
);
