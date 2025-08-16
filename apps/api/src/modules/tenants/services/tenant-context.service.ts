import { Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Inject } from '@nestjs/common';
import { Request } from 'express';
import { TenantContext } from '../dto/tenant.dto';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Tenant context service for managing current tenant state
 * Uses request-scoped injection to maintain tenant context per request
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable({ scope: Scope.REQUEST })
export class TenantContextService {
  private tenantContext: TenantContext | null = null;
  private isSet = false;

  constructor(
    @Inject(REQUEST) private readonly request: Request,
    private readonly logger: CustomLogger,
  ) {}

  /**
   * Set the current tenant context
   */
  setTenant(tenant: TenantContext): void {
    if (this.isSet) {
      this.logger.warn('Tenant context is already set for this request', {
        currentTenant: this.tenantContext?.slug,
        newTenant: tenant.slug,
        requestId: this.getRequestId(),
      });
      return;
    }

    this.tenantContext = tenant;
    this.isSet = true;

    // Also set on request object for backward compatibility
    (this.request as any).tenant = tenant;

    this.logger.debug('Tenant context set', {
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      requestId: this.getRequestId(),
    });
  }

  /**
   * Get the current tenant context
   */
  getTenant(): TenantContext | null {
    return this.tenantContext;
  }

  /**
   * Get the current tenant ID
   */
  getTenantId(): string | null {
    return this.tenantContext?.id || null;
  }

  /**
   * Get the current tenant slug
   */
  getTenantSlug(): string | null {
    return this.tenantContext?.slug || null;
  }

  /**
   * Check if tenant context is set
   */
  isSetContext(): boolean {
    return this.isSet && this.tenantContext !== null;
  }

  /**
   * Require tenant context (throw error if not set)
   */
  requireTenant(): TenantContext {
    if (!this.tenantContext) {
      this.logger.error('Tenant context is required but not set', undefined, {
        requestPath: this.request.path,
        requestMethod: this.request.method,
        requestId: this.getRequestId(),
      });
      throw new Error('Tenant context is required but not available');
    }
    return this.tenantContext;
  }

  /**
   * Clear the tenant context (for testing purposes)
   */
  clearTenant(): void {
    this.tenantContext = null;
    this.isSet = false;
    delete (this.request as any).tenant;
    
    this.logger.debug('Tenant context cleared', {
      requestId: this.getRequestId(),
    });
  }

  /**
   * Get enhanced tenant context with request metadata
   */
  getEnhancedContext(): {
    tenant: TenantContext | null;
    request: {
      id: string;
      path: string;
      method: string;
      ip: string;
      userAgent?: string;
    };
  } {
    return {
      tenant: this.tenantContext,
      request: {
        id: this.getRequestId(),
        path: this.request.path,
        method: this.request.method,
        ip: this.getClientIP(),
        userAgent: this.request.headers['user-agent'],
      },
    };
  }

  /**
   * Check if current tenant matches a specific tenant ID
   */
  isTenant(tenantId: string): boolean {
    return this.tenantContext?.id === tenantId;
  }

  /**
   * Check if current tenant has a specific status
   */
  hasTenantStatus(status: string): boolean {
    return this.tenantContext?.status === status;
  }

  /**
   * Get tenant setting by key
   */
  getTenantSetting<T = any>(key: string, defaultValue?: T): T | undefined {
    if (!this.tenantContext?.settings) {
      return defaultValue;
    }
    
    const value = this.tenantContext.settings[key];
    return value !== undefined ? value : defaultValue;
  }

  /**
   * Get tenant metadata by key
   */
  getTenantMetadata<T = any>(key: string, defaultValue?: T): T | undefined {
    if (!this.tenantContext?.metadata) {
      return defaultValue;
    }
    
    const value = this.tenantContext.metadata[key];
    return value !== undefined ? value : defaultValue;
  }

  /**
   * Get timezone-aware current date
   */
  getCurrentDate(): Date {
    const date = new Date();
    
    if (this.tenantContext?.timezone && this.tenantContext.timezone !== 'UTC') {
      // Note: For proper timezone handling, you might want to use a library like date-fns or moment.js
      // This is a simplified implementation
      try {
        return new Date(date.toLocaleString('en-US', { timeZone: this.tenantContext.timezone }));
      } catch (error) {
        this.logger.warn('Invalid timezone in tenant context, falling back to UTC', {
          timezone: this.tenantContext.timezone,
          tenantId: this.tenantContext.id,
        });
        return date;
      }
    }
    
    return date;
  }

  /**
   * Format date according to tenant locale and timezone
   */
  formatDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
    const locale = this.tenantContext?.locale || 'en-US';
    const timezone = this.tenantContext?.timezone || 'UTC';
    
    const defaultOptions: Intl.DateTimeFormatOptions = {
      timeZone: timezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      ...options,
    };
    
    try {
      return date.toLocaleString(locale, defaultOptions);
    } catch (error) {
      this.logger.warn('Error formatting date with tenant locale/timezone', {
        locale,
        timezone,
        error: (error as Error).message,
      });
      return date.toISOString();
    }
  }

  /**
   * Create scoped logger with tenant context
   */
  createScopedLogger(scope: string) {
    const enhancedContext = this.getEnhancedContext();
    
    return {
      debug: (message: string, meta?: any) => {
        this.logger.debug(message, {
          scope,
          tenantId: enhancedContext.tenant?.id,
          tenantSlug: enhancedContext.tenant?.slug,
          requestId: enhancedContext.request.id,
          ...meta,
        });
      },
      info: (message: string, meta?: any) => {
        this.logger.info(message, {
          scope,
          tenantId: enhancedContext.tenant?.id,
          tenantSlug: enhancedContext.tenant?.slug,
          requestId: enhancedContext.request.id,
          ...meta,
        });
      },
      warn: (message: string, meta?: any) => {
        this.logger.warn(message, {
          scope,
          tenantId: enhancedContext.tenant?.id,
          tenantSlug: enhancedContext.tenant?.slug,
          requestId: enhancedContext.request.id,
          ...meta,
        });
      },
      error: (message: string, meta?: any) => {
        this.logger.error(message, {
          scope,
          tenantId: enhancedContext.tenant?.id,
          tenantSlug: enhancedContext.tenant?.slug,
          requestId: enhancedContext.request.id,
          ...meta,
        });
      },
    };
  }

  /**
   * Get request ID for correlation
   */
  private getRequestId(): string {
    return (this.request as any).id || 
           this.request.headers['x-request-id'] as string || 
           this.request.headers['x-correlation-id'] as string ||
           'unknown';
  }

  /**
   * Get client IP address
   */
  private getClientIP(): string {
    return (
      (this.request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      this.request.headers['x-real-ip'] as string ||
      this.request.connection.remoteAddress ||
      this.request.socket.remoteAddress ||
      'unknown'
    );
  }
}
