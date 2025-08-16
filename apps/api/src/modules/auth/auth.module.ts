import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';

// Services
import { AuthService } from './services/auth.service';
import { PasswordService } from './services/password.service';
import { JwtService as CustomJwtService } from './services/jwt.service';
import { SessionService } from './services/session.service';

// Controllers
import { AuthController } from './controllers/auth.controller';

// Guards
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { SessionAuthGuard } from './guards/session-auth.guard';

// Common modules
import { DatabaseModule } from '@/common/database/database.module';
import { LoggingModule } from '@/common/logging/logging.module';

/**
 * Authentication module
 * Provides complete authentication functionality including:
 * - User login/registration
 * - JWT token management
 * - Password security
 * - Role-based access control
 * - Email verification
 * - Password reset flows
 */
@Module({
  imports: [
    // Configuration
    ConfigModule,

    // JWT module configuration
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        // Default configuration - specific tokens use different secrets
        secret: configService.get<string>('JWT_ACCESS_SECRET') || 'default-secret',
        signOptions: {
          expiresIn: configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m',
        },
      }),
      inject: [ConfigService],
    }) as any,

    // Common modules
    DatabaseModule,
    LoggingModule,
  ],
  controllers: [AuthController],
  providers: [
    // Services
    AuthService,
    PasswordService,
    CustomJwtService,
    SessionService,

    // Guards
    JwtAuthGuard,
    RolesGuard,
    SessionAuthGuard,

    // Global guard registration
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [
    // Export services for use in other modules
    AuthService,
    PasswordService,
    CustomJwtService,
    SessionService,
    JwtAuthGuard,
    RolesGuard,
    SessionAuthGuard,
  ],
})
export class AuthModule {}
