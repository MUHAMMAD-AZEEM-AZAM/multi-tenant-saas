import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EnvironmentVariables } from '@/common/config/environment.config';
import { CustomLogger } from '@/common/logging/logger.service';
import { PrismaService } from '@/common/database/prisma.service';
import { HealthController } from '@/common/health/health.controller';
import { HealthService } from '@/common/health/health.service';
import { AuthModule } from './modules/auth/auth.module';
import { TenantsModule } from './modules/tenants/tenants.module';

@Module({
  imports: [
    // Configuration module with validation
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validate: async (config: Record<string, unknown>) => {
        const validatedConfig = plainToClass(EnvironmentVariables, config, {
          enableImplicitConversion: true,
        });
        const errors = await validate(validatedConfig, {
          skipMissingProperties: false,
        });
        if (errors.length > 0) {
          throw new Error(`Configuration validation error: ${errors}`);
        }
        return validatedConfig;
      },
    }) as any,
    // Rate limiting module
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      },
    ]) as any,
    // Feature modules
    AuthModule,
    TenantsModule,
  ],
  controllers: [
    AppController,
    HealthController,
  ],
  providers: [
    AppService,
    CustomLogger,
    PrismaService,
    HealthService,
    // Global rate limiting guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
