import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import Redis from 'redis';
import { CustomLogger } from '@/common/logging/logger.service';

/**
 * Health check status enumeration
 */
export enum HealthStatus {
  HEALTHY = 'healthy',
  UNHEALTHY = 'unhealthy',
  DEGRADED = 'degraded',
}

/**
 * Individual service health check result
 */
export interface ServiceHealth {
  name: string;
  status: HealthStatus;
  responseTime: number;
  details?: Record<string, unknown>;
  error?: string;
}

/**
 * Overall application health response
 */
export interface HealthResponse {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  version: string;
  services: ServiceHealth[];
  summary: {
    total: number;
    healthy: number;
    unhealthy: number;
    degraded: number;
  };
}

/**
 * Health check service for monitoring application and dependencies
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly logger: CustomLogger,
  ) {}

  /**
   * Perform comprehensive health check
   */
  async getHealthStatus(): Promise<HealthResponse> {
    const startTime = Date.now();
    this.logger.debug('Starting health check');

    const services: ServiceHealth[] = [];

    // Check all critical services in parallel
    const healthChecks = [
      this.checkDatabase(),
      this.checkRedis(),
      this.checkMemory(),
      this.checkDisk(),
    ];

    const results = await Promise.allSettled(healthChecks);
    
    // Process results
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        services.push(result.value);
      } else {
        services.push({
          name: this.getServiceNameByIndex(index),
          status: HealthStatus.UNHEALTHY,
          responseTime: Date.now() - startTime,
          error: result.reason?.message || 'Unknown error',
        });
      }
    });

    // Calculate overall status
    const overallStatus = this.calculateOverallStatus(services);
    
    // Build response
    const response: HealthResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      services,
      summary: this.calculateSummary(services),
    };

    this.logger.debug(`Health check completed in ${Date.now() - startTime}ms`, {
      status: overallStatus,
      serviceCount: services.length,
    });

    return response;
  }

  /**
   * Check database connectivity
   */
  private async checkDatabase(): Promise<ServiceHealth> {
    const startTime = Date.now();
    const serviceName = 'database';

    try {
      // Simple query to check connectivity
      await this.prisma.$queryRaw`SELECT 1`;
      
      // Additional check: count tenants (basic functionality test)
      const tenantCount = await this.prisma.tenant.count();
      
      const responseTime = Date.now() - startTime;

      return {
        name: serviceName,
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          connected: true,
          tenantCount,
          pool: 'active',
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.logger.error(`Database health check failed`, (error as Error).stack);

      return {
        name: serviceName,
        status: HealthStatus.UNHEALTHY,
        responseTime,
        error: (error as Error).message,
        details: {
          connected: false,
        },
      };
    }
  }

  /**
   * Check Redis connectivity
   */
  private async checkRedis(): Promise<ServiceHealth> {
    const startTime = Date.now();
    const serviceName = 'redis';

    let redisClient: Redis.RedisClientType | null = null;

    try {
      const redisUrl = this.getRedisUrl();
      redisClient = Redis.createClient({ url: redisUrl });
      
      await redisClient.connect();
      
      // Test basic functionality
      const testKey = 'health_check_test';
      const testValue = Date.now().toString();
      
      await redisClient.set(testKey, testValue, { EX: 10 }); // 10 seconds TTL
      const retrievedValue = await redisClient.get(testKey);
      
      if (retrievedValue !== testValue) {
        throw new Error('Redis read/write test failed');
      }

      // Clean up test key
      await redisClient.del(testKey);
      
      const responseTime = Date.now() - startTime;

      return {
        name: serviceName,
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          connected: true,
          readWrite: true,
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.logger.error(`Redis health check failed`, (error as Error).stack);

      return {
        name: serviceName,
        status: HealthStatus.UNHEALTHY,
        responseTime,
        error: (error as Error).message,
        details: {
          connected: false,
        },
      };
    } finally {
      if (redisClient) {
        try {
          await redisClient.disconnect();
        } catch (disconnectError) {
          this.logger.warn('Error disconnecting Redis client', { error: disconnectError });
        }
      }
    }
  }

  /**
   * Check memory usage
   */
  private async checkMemory(): Promise<ServiceHealth> {
    const startTime = Date.now();
    const serviceName = 'memory';

    try {
      const memoryUsage = process.memoryUsage();
      const totalMemory = memoryUsage.heapTotal;
      const usedMemory = memoryUsage.heapUsed;
      const memoryUsagePercent = (usedMemory / totalMemory) * 100;

      let status = HealthStatus.HEALTHY;
      
      if (memoryUsagePercent > 90) {
        status = HealthStatus.UNHEALTHY;
      } else if (memoryUsagePercent > 80) {
        status = HealthStatus.DEGRADED;
      }

      const responseTime = Date.now() - startTime;

      return {
        name: serviceName,
        status,
        responseTime,
        details: {
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
          external: Math.round(memoryUsage.external / 1024 / 1024), // MB
          rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
          usagePercent: Math.round(memoryUsagePercent * 100) / 100,
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        name: serviceName,
        status: HealthStatus.UNHEALTHY,
        responseTime,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Check disk space (simplified version)
   */
  private async checkDisk(): Promise<ServiceHealth> {
    const startTime = Date.now();
    const serviceName = 'disk';

    try {
      // Note: In a real implementation, you might want to use a library
      // like 'diskusage' to get actual disk statistics
      // For now, we'll just check if we can write to temp directory
      
      const fs = await import('fs/promises');
      const path = await import('path');
      const os = await import('os');
      
      const tempDir = os.tmpdir();
      const testFile = path.join(tempDir, `health-check-${Date.now()}.tmp`);
      
      // Test write capability
      await fs.writeFile(testFile, 'health check test', 'utf8');
      await fs.unlink(testFile);

      const responseTime = Date.now() - startTime;

      return {
        name: serviceName,
        status: HealthStatus.HEALTHY,
        responseTime,
        details: {
          writable: true,
          tempDir,
        },
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        name: serviceName,
        status: HealthStatus.UNHEALTHY,
        responseTime,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Calculate overall application status based on service statuses
   */
  private calculateOverallStatus(services: ServiceHealth[]): HealthStatus {
    const statuses = services.map(service => service.status);
    
    if (statuses.includes(HealthStatus.UNHEALTHY)) {
      return HealthStatus.UNHEALTHY;
    }
    
    if (statuses.includes(HealthStatus.DEGRADED)) {
      return HealthStatus.DEGRADED;
    }
    
    return HealthStatus.HEALTHY;
  }

  /**
   * Calculate service status summary
   */
  private calculateSummary(services: ServiceHealth[]): {
    total: number;
    healthy: number;
    unhealthy: number;
    degraded: number;
  } {
    return {
      total: services.length,
      healthy: services.filter(s => s.status === HealthStatus.HEALTHY).length,
      unhealthy: services.filter(s => s.status === HealthStatus.UNHEALTHY).length,
      degraded: services.filter(s => s.status === HealthStatus.DEGRADED).length,
    };
  }

  /**
   * Get service name by index (for error handling)
   */
  private getServiceNameByIndex(index: number): string {
    const serviceNames = ['database', 'redis', 'memory', 'disk'];
    return serviceNames[index] || 'unknown';
  }

  /**
   * Get Redis URL from environment
   */
  private getRedisUrl(): string {
    const host = process.env.REDIS_HOST || 'localhost';
    const port = process.env.REDIS_PORT || '6379';
    const password = process.env.REDIS_PASSWORD;
    
    const auth = password ? `:${password}@` : '';
    return `redis://${auth}${host}:${port}`;
  }

  /**
   * Simple liveness check (always returns healthy if app is running)
   */
  async getLivenessStatus(): Promise<{ status: HealthStatus; timestamp: string }> {
    return {
      status: HealthStatus.HEALTHY,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Readiness check (checks if app is ready to receive traffic)
   */
  async getReadinessStatus(): Promise<{ status: HealthStatus; timestamp: string; details: string[] }> {
    const issues: string[] = [];

    try {
      // Quick database connectivity check
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      issues.push('Database connection failed');
    }

    const isReady = issues.length === 0;
    
    return {
      status: isReady ? HealthStatus.HEALTHY : HealthStatus.UNHEALTHY,
      timestamp: new Date().toISOString(),
      details: issues,
    };
  }
}
