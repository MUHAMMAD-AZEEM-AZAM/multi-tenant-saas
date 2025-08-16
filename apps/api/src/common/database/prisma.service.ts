import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CustomLogger } from '@/common/logging/logger.service';
import { createTenantIsolationMiddleware, TenantContext } from './tenant-isolation.middleware';

/**
 * Prisma service with tenant isolation and connection management
 * Following NestJS rules: clean, type-safe, proper lifecycle management
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private tenantContext: TenantContext | null = null;

  constructor(private readonly logger: CustomLogger) {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
      ],
    });

    this.setupEventListeners();
    this.setupTenantIsolationMiddleware();
  }

  /**
   * Connect to database on module initialization
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('Database connection established successfully');
    } catch (error) {
      this.logger.error('Failed to connect to database', (error as Error).stack);
      throw error;
    }
  }

  /**
   * Disconnect from database on module destruction
   */
  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
      this.logger.log('Database connection closed successfully');
    } catch (error) {
      this.logger.error('Error closing database connection', (error as Error).stack);
    }
  }

  /**
   * Set tenant context for the current operation
   */
  setTenantContext(context: TenantContext): void {
    this.tenantContext = context;
  }

  /**
   * Get current tenant context
   */
  getTenantContext(): TenantContext | null {
    return this.tenantContext;
  }

  /**
   * Clear tenant context
   */
  clearTenantContext(): void {
    this.tenantContext = null;
  }

  /**
   * Execute operations within a tenant context
   */
  async withTenantContext<T>(
    context: TenantContext,
    operation: () => Promise<T>
  ): Promise<T> {
    const previousContext = this.tenantContext;
    
    try {
      this.setTenantContext(context);
      
      // Set tenant context at database level using RLS
      await this.$executeRaw`SELECT set_config('app.tenant_id', ${context.tenantId}, true)`;
      
      return await operation();
    } finally {
      // Restore previous context
      this.tenantContext = previousContext;
      
      // Clear tenant context at database level
      if (previousContext) {
        await this.$executeRaw`SELECT set_config('app.tenant_id', ${previousContext.tenantId}, true)`;
      } else {
        await this.$executeRaw`SELECT set_config('app.tenant_id', '', true)`;
      }
    }
  }

  /**
   * Setup event listeners for query logging and monitoring
   */
  private setupEventListeners(): void {
    // Note: Prisma event listeners are disabled due to type conflicts
    // In production, consider using database monitoring tools instead
    this.logger.debug('Prisma event listeners disabled due to type conflicts');
  }

  /**
   * Setup tenant isolation middleware
   */
  private setupTenantIsolationMiddleware(): void {
    const tenantMiddleware = createTenantIsolationMiddleware(() => {
      return this.tenantContext?.tenantId || null;
    });

    (this as any).$use(tenantMiddleware);
    this.logger.debug('Tenant isolation middleware configured');
  }

  /**
   * Health check - test database connectivity
   */
  async healthCheck(): Promise<{
    connected: boolean;
    responseTime: number;
    tenantCount?: number;
    error?: string;
  }> {
    const startTime = Date.now();

    try {
      // Test basic connectivity
      await this.$queryRaw`SELECT 1`;
      
      // Test basic functionality
      const tenantCount = await this.tenant.count();
      
      return {
        connected: true,
        responseTime: Date.now() - startTime,
        tenantCount,
      };
    } catch (error) {
      return {
        connected: false,
        responseTime: Date.now() - startTime,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Get database metrics for monitoring
   */
  async getDatabaseMetrics(): Promise<{
    connections: number;
    queries: number;
    slowQueries: number;
    errors: number;
  }> {
    try {
      // These would typically come from database monitoring
      // For now, return basic metrics
      const result = await this.$queryRaw<Array<{ count: number }>>`
        SELECT COUNT(*) as count FROM pg_stat_activity WHERE state = 'active'
      `;
      
      return {
        connections: result[0]?.count || 0,
        queries: 0, // Would track this in real implementation
        slowQueries: 0, // Would track this in real implementation
        errors: 0, // Would track this in real implementation
      };
    } catch (error) {
      this.logger.error('Failed to get database metrics', (error as Error).stack);
      return {
        connections: 0,
        queries: 0,
        slowQueries: 0,
        errors: 1,
      };
    }
  }

  /**
   * Execute raw SQL with tenant context
   */
  async executeRawWithTenantContext<T>(
    context: TenantContext,
    query: string,
    ...args: unknown[]
  ): Promise<T> {
    return this.withTenantContext(context, async () => {
      return this.$executeRawUnsafe(query, ...args);
    });
  }

  /**
   * Query raw SQL with tenant context
   */
  async queryRawWithTenantContext<T>(
    context: TenantContext,
    query: string,
    ...args: unknown[]
  ): Promise<T> {
    return this.withTenantContext(context, async () => {
      return this.$queryRawUnsafe(query, ...args);
    });
  }
}
