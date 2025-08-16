import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { TenantController } from './controllers/tenant.controller';
import { TenantService } from './services/tenant.service';
import { TenantContextService } from './services/tenant-context.service';
import { TenantDiscoveryMiddleware } from './middleware/tenant-discovery.middleware';
import { PrismaService } from '@/common/database/prisma.service';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Tenant Management Module
 * Handles tenant operations, context management, and domain verification
 * Following NestJS rules: clean module structure, proper dependencies
 */
@Module({
  controllers: [TenantController],
  providers: [
    TenantService,
    TenantContextService,
    TenantDiscoveryMiddleware,
    PrismaService,
    CustomLogger,
  ],
  exports: [
    TenantService,
    TenantContextService,
    TenantDiscoveryMiddleware,
  ],
})
export class TenantsModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply tenant discovery middleware to all routes except those that should skip it
    consumer
      .apply(TenantDiscoveryMiddleware)
      .exclude(
        // Health check endpoints
        { path: 'health', method: RequestMethod.GET },
        { path: 'api/health', method: RequestMethod.GET },
        
        // Auth endpoints that don't need tenant context initially
        { path: 'api/auth/login', method: RequestMethod.POST },
        { path: 'api/auth/register', method: RequestMethod.POST },
        { path: 'api/auth/refresh', method: RequestMethod.POST },
        { path: 'api/auth/forgot-password', method: RequestMethod.POST },
        { path: 'api/auth/reset-password', method: RequestMethod.POST },
        { path: 'api/auth/verify-email', method: RequestMethod.POST },
        { path: 'api/auth/health', method: RequestMethod.GET },
        
        // Static assets
        { path: 'favicon.ico', method: RequestMethod.GET },
        { path: 'robots.txt', method: RequestMethod.GET },
        
        // API documentation
        { path: 'api/docs', method: RequestMethod.ALL },
        { path: 'api/docs/(.*)', method: RequestMethod.ALL },
      )
      .forRoutes('*');
  }
}
