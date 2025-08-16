import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TenantService } from '../services/tenant.service';
import { TenantContextService } from '../services/tenant-context.service';
import { TenantDiscovery, TenantContext } from '../dto/tenant.dto';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Tenant discovery middleware
 * Detects tenant from subdomain, custom domain, or headers
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class TenantDiscoveryMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantService: TenantService,
    private readonly tenantContextService: TenantContextService,
    private readonly logger: CustomLogger,
  ) {}

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Skip tenant discovery for certain paths
      if (this.shouldSkipTenantDiscovery(req.path)) {
        return next();
      }

      const discovery = await this.discoverTenant(req);
      
      if (discovery.tenant) {
        // Check if tenant is active
        if (discovery.tenant.status !== 'ACTIVE') {
          this.logger.warn('Attempt to access inactive tenant', {
            tenantId: discovery.tenant.id,
            tenantSlug: discovery.tenant.slug,
            status: discovery.tenant.status,
            source: discovery.source,
            identifier: discovery.identifier,
          });
          throw new UnauthorizedException('Tenant is not active');
        }

        // Set tenant context
        this.tenantContextService.setTenant(discovery.tenant);

        this.logger.debug('Tenant discovered and context set', {
          tenantId: discovery.tenant.id,
          tenantSlug: discovery.tenant.slug,
          source: discovery.source,
          identifier: discovery.identifier,
          requestPath: req.path,
        });
      } else {
        this.logger.debug('No tenant discovered', {
          source: discovery.source,
          identifier: discovery.identifier,
          requestPath: req.path,
          host: req.headers.host,
        });

        // For certain paths, require tenant
        if (this.requiresTenantContext(req.path)) {
          throw new UnauthorizedException('Tenant context is required');
        }
      }

      next();
    } catch (error) {
      this.logger.error('Tenant discovery failed', (error as Error).stack, {
        error: (error as Error).message,
        requestPath: req.path,
        host: req.headers.host,
        userAgent: req.headers['user-agent'],
      });
      next(error);
    }
  }

  /**
   * Discover tenant from various sources
   */
  private async discoverTenant(req: Request): Promise<TenantDiscovery> {
    // 1. Try JWT token first (if available)
    const jwtTenant = await this.discoverFromJWT(req);
    if (jwtTenant) {
      return jwtTenant;
    }

    // 2. Try custom domain
    const domainTenant = await this.discoverFromDomain(req);
    if (domainTenant) {
      return domainTenant;
    }

    // 3. Try subdomain
    const subdomainTenant = await this.discoverFromSubdomain(req);
    if (subdomainTenant) {
      return subdomainTenant;
    }

    // 4. Try headers
    const headerTenant = await this.discoverFromHeaders(req);
    if (headerTenant) {
      return headerTenant;
    }

    // No tenant found
    return {
      tenant: null,
      source: 'header',
      identifier: 'not-found',
    };
  }

  /**
   * Discover tenant from JWT token
   */
  private async discoverFromJWT(req: Request): Promise<TenantDiscovery | null> {
    // Extract tenant ID from JWT payload if available
    // This would typically be set by the auth guard
    const user = (req as any).user;
    if (user && user.tenantId) {
      try {
        const tenant = await this.tenantService.findById(user.tenantId);
        if (tenant) {
          return {
            tenant: this.mapToTenantContext(tenant),
            source: 'jwt',
            identifier: user.tenantId,
          };
        }
      } catch (error) {
        this.logger.warn('Failed to load tenant from JWT', {
          tenantId: user.tenantId,
          error: (error as Error).message,
        });
      }
    }
    return null;
  }

  /**
   * Discover tenant from custom domain
   */
  private async discoverFromDomain(req: Request): Promise<TenantDiscovery | null> {
    const host = req.headers.host;
    if (!host) {
      return null;
    }

    // Remove port from host if present
    const domain = host.split(':')[0];
    if (!domain) {
      return null;
    }

    // Skip localhost and IP addresses
    if (this.isLocalhost(domain) || this.isIPAddress(domain)) {
      return null;
    }

    try {
      const tenant = await this.tenantService.findByDomain(domain);
      if (tenant) {
        return {
          tenant: this.mapToTenantContext(tenant),
          source: 'domain',
          identifier: domain,
        };
      }
    } catch (error) {
      this.logger.warn('Failed to load tenant from domain', {
        domain,
        error: (error as Error).message,
      });
    }

    return null;
  }

  /**
   * Discover tenant from subdomain
   */
  private async discoverFromSubdomain(req: Request): Promise<TenantDiscovery | null> {
    const host = req.headers.host;
    if (!host) {
      return null;
    }

    // Remove port from host if present
    const domain = host.split(':')[0];
    if (!domain) {
      return null;
    }
    
    const parts = domain.split('.');

    // Need at least 2 parts for subdomain (subdomain.domain.com)
    if (parts.length < 2) {
      return null;
    }

    const subdomain = parts[0];
    if (!subdomain) {
      return null;
    }

    // Skip common subdomains and localhost
    if (this.isCommonSubdomain(subdomain) || this.isLocalhost(domain)) {
      return null;
    }

    try {
      const tenant = await this.tenantService.findBySlug(subdomain);
      if (tenant) {
        return {
          tenant: this.mapToTenantContext(tenant),
          source: 'subdomain',
          identifier: subdomain,
        };
      }
    } catch (error) {
      this.logger.warn('Failed to load tenant from subdomain', {
        subdomain,
        error: (error as Error).message,
      });
    }

    return null;
  }

  /**
   * Discover tenant from headers
   */
  private async discoverFromHeaders(req: Request): Promise<TenantDiscovery | null> {
    // Try X-Tenant-ID header
    const tenantId = req.headers['x-tenant-id'] as string;
    if (tenantId) {
      try {
        const tenant = await this.tenantService.findById(tenantId);
        if (tenant) {
          return {
            tenant: this.mapToTenantContext(tenant),
            source: 'header',
            identifier: tenantId,
          };
        }
      } catch (error) {
        this.logger.warn('Failed to load tenant from X-Tenant-ID header', {
          tenantId,
          error: (error as Error).message,
        });
      }
    }

    // Try X-Tenant-Slug header
    const tenantSlug = req.headers['x-tenant-slug'] as string;
    if (tenantSlug) {
      try {
        const tenant = await this.tenantService.findBySlug(tenantSlug);
        if (tenant) {
          return {
            tenant: this.mapToTenantContext(tenant),
            source: 'header',
            identifier: tenantSlug,
          };
        }
      } catch (error) {
        this.logger.warn('Failed to load tenant from X-Tenant-Slug header', {
          tenantSlug,
          error: (error as Error).message,
        });
      }
    }

    return null;
  }

  /**
   * Check if tenant discovery should be skipped for a path
   */
  private shouldSkipTenantDiscovery(path: string): boolean {
    const skipPaths = [
      '/health',
      '/api/health',
      '/api/auth/health',
      '/api/docs',
      '/favicon.ico',
      '/robots.txt',
    ];

    return skipPaths.some(skipPath => path.startsWith(skipPath));
  }

  /**
   * Check if path requires tenant context
   */
  private requiresTenantContext(path: string): boolean {
    // Paths that definitely need tenant context
    const tenantRequiredPaths = [
      '/api/tenants',
      '/api/users',
      '/api/roles',
      '/api/api-keys',
      '/api/webhooks',
      '/api/files',
      '/api/audit-logs',
    ];

    // Auth endpoints don't require tenant context initially
    const authPaths = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/refresh',
      '/api/auth/forgot-password',
      '/api/auth/reset-password',
      '/api/auth/verify-email',
      '/api/auth/health',
    ];

    // Skip tenant requirement for auth paths
    if (authPaths.some(authPath => path.startsWith(authPath))) {
      return false;
    }

    return tenantRequiredPaths.some(requiredPath => path.startsWith(requiredPath));
  }

  /**
   * Check if domain is localhost
   */
  private isLocalhost(domain: string): boolean {
    return domain === 'localhost' || 
           domain.startsWith('localhost:') ||
           domain === '127.0.0.1' ||
           domain.startsWith('127.0.0.1:');
  }

  /**
   * Check if domain is an IP address
   */
  private isIPAddress(domain: string): boolean {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(domain);
  }

  /**
   * Check if subdomain is common and should be skipped
   */
  private isCommonSubdomain(subdomain: string): boolean {
    const commonSubdomains = [
      'www',
      'api',
      'app',
      'admin',
      'mail',
      'ftp',
      'cpanel',
      'whm',
      'webmail',
      'staging',
      'test',
      'dev',
      'development',
    ];

    return commonSubdomains.includes(subdomain.toLowerCase());
  }

  /**
   * Map Prisma tenant to TenantContext
   */
  private mapToTenantContext(tenant: any): TenantContext {
    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      status: tenant.status,
      timezone: tenant.timezone,
      locale: tenant.locale,
      metadata: tenant.metadata,
      settings: tenant.settings,
    };
  }
}
