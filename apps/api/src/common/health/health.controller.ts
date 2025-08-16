import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService, HealthResponse, HealthStatus } from './health.service';

/**
 * Health check controller for monitoring endpoints
 * Following NestJS rules: clean, single responsibility, proper HTTP status codes
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Comprehensive health check endpoint
   * Returns detailed status of all application components
   */
  @Get()
  @ApiOperation({ 
    summary: 'Get comprehensive health status',
    description: 'Returns detailed health information for all application components and dependencies'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Health status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['healthy', 'unhealthy', 'degraded'] },
        timestamp: { type: 'string', format: 'date-time' },
        uptime: { type: 'number' },
        version: { type: 'string' },
        services: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              status: { type: 'string', enum: ['healthy', 'unhealthy', 'degraded'] },
              responseTime: { type: 'number' },
              details: { type: 'object' },
              error: { type: 'string' }
            }
          }
        },
        summary: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            healthy: { type: 'number' },
            unhealthy: { type: 'number' },
            degraded: { type: 'number' }
          }
        }
      }
    }
  })
  async getHealth(): Promise<HealthResponse> {
    return this.healthService.getHealthStatus();
  }

  /**
   * Kubernetes liveness probe endpoint
   * Simple endpoint to check if the application is alive
   */
  @Get('live')
  @ApiOperation({ 
    summary: 'Liveness probe',
    description: 'Simple liveness check for Kubernetes or container orchestration. Returns 200 if application is alive.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Application is alive',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['healthy'] },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async getLiveness(): Promise<{ status: HealthStatus; timestamp: string }> {
    return this.healthService.getLivenessStatus();
  }

  /**
   * Kubernetes readiness probe endpoint
   * Checks if the application is ready to receive traffic
   */
  @Get('ready')
  @ApiOperation({ 
    summary: 'Readiness probe',
    description: 'Readiness check for Kubernetes or load balancers. Returns 200 if application is ready to receive traffic.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Application is ready to receive traffic',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['healthy', 'unhealthy'] },
        timestamp: { type: 'string', format: 'date-time' },
        details: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  @ApiResponse({ 
    status: 503, 
    description: 'Application is not ready to receive traffic' 
  })
  async getReadiness(): Promise<{ status: HealthStatus; timestamp: string; details: string[] }> {
    return this.healthService.getReadinessStatus();
  }
}
