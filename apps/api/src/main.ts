import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { CustomLogger } from '@/common/logging/logger.service';
import { EnvironmentVariables } from '@/common/config/environment.config';
import { PrismaService } from '@/common/database/prisma.service';

/**
 * Bootstrap the NestJS application with security, validation, and documentation
 * Following NestJS rules: clean bootstrap, proper error handling
*/
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: false, // We'll use our custom logger
  });
  
  // Get configuration service
  const configService = app.get(ConfigService<EnvironmentVariables>);
  const logger = app.get(CustomLogger);
 // const prismaService = app.get(PrismaService);
  
  const port = configService.get('APP_PORT', 3001);
  const host = configService.get('APP_HOST', 'localhost');
  
  await app.listen("3001", "http://localhost");
  // Use custom logger
  app.useLogger(logger);

  // Cookie parser middleware (for session management)
  app.use(cookieParser());

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  }));

  // CORS configuration
  if (configService.get('ENABLE_CORS', true)) {
    app.enableCors({
      origin: configService.get('CORS_ORIGIN')?.split(',') || ['http://localhost:3000'],
      methods: configService.get('CORS_METHODS')?.split(',') || ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID', 'X-Correlation-ID'],
      credentials: true,
    });
  }

  // API versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get('API_VERSION', 'v1'),
  });

  // Global API prefix
  const apiPrefix = configService.get('API_PREFIX', 'api');
  app.setGlobalPrefix(apiPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Remove non-whitelisted properties
      forbidNonWhitelisted: true, // Throw error for non-whitelisted properties
      transform: true, // Automatically transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true, // Allow implicit type conversion
      },
      disableErrorMessages: configService.get('NODE_ENV') === 'production',
    }),
  );

  // Swagger documentation
  if (configService.get('ENABLE_API_DOCS', true)) {
    const config = new DocumentBuilder()
      .setTitle(configService.get('SWAGGER_TITLE', 'Multi-Tenant SaaS API'))
      .setDescription(configService.get('SWAGGER_DESCRIPTION', 'API for Multi-Tenant SaaS Boilerplate'))
      .setVersion(configService.get('SWAGGER_VERSION', '1.0'))
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        'JWT',
      )
      .addApiKey(
        {
          type: 'apiKey',
          name: 'X-API-Key',
          in: 'header',
        },
        'API_KEY',
      )
      .addTag('Health', 'Health check and monitoring endpoints')
      .addTag('Auth', 'Authentication and authorization')
      .addTag('Tenants', 'Tenant management')
      .addTag('Users', 'User management')
      .addTag('API Keys', 'API key management')
      .addTag('Webhooks', 'Webhook management')
      .addTag('Files', 'File storage and management')
      .addTag('Billing', 'Billing and subscription management')
      .addTag('Audit', 'Audit logs and activity tracking')
      .build();

    const document = SwaggerModule.createDocument(app as any, config);
    SwaggerModule.setup(`${apiPrefix}/docs`, app as any, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });

    logger.log(`📚 API Documentation available at: http://localhost:${configService.get('APP_PORT')}/${apiPrefix}/docs`);
  }

  // Graceful shutdown
  app.enableShutdownHooks();

  // Start the application
  console.log(port, host);

  // Log startup information
  logger.log(`🚀 Application started successfully!`);
  logger.log(`📡 Server running on: http://${host}:${port}`);
  logger.log(`🏥 Health check: http://${host}:${port}/${apiPrefix}/health`);
  logger.log(`🔧 Environment: ${configService.get('NODE_ENV', 'development')}`);

  // Test database connection
  
}

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
bootstrap().catch((error: Error) => {
  console.error('Application failed to start:', error);
  process.exit(1);
});
