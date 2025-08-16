import { Transform } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString, IsUrl, Min, Max } from 'class-validator';

/**
 * Environment configuration class with validation
 * Following NestJS rules: clean, type-safe, single responsibility
 */
export class EnvironmentVariables {
  // Application Configuration
  @IsNumber()
  @Min(1000)
  @Max(65535)
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  APP_PORT: number = 3001;

  @IsString()
  APP_HOST: string = 'localhost';

  @IsString()
  NODE_ENV: string = 'development';

  // API Configuration
  @IsString()
  API_PREFIX: string = 'api';

  @IsString()
  API_VERSION: string = 'v1';

  // Database Configuration
  @IsOptional()
  @IsUrl()
  DATABASE_URL?: string;

  // Redis Configuration
  @IsString()
  REDIS_HOST: string = 'localhost';

  @IsNumber()
  @Min(1)
  @Max(65535)
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  REDIS_PORT: number = 6379;

  @IsOptional()
  @IsString()
  REDIS_PASSWORD?: string;

  // JWT Configuration
  @IsOptional()
  @IsString()
  JWT_ACCESS_SECRET?: string;

  @IsOptional()
  @IsString()
  JWT_REFRESH_SECRET?: string;

  @IsString()
  JWT_ACCESS_EXPIRES_IN: string = '15m';

  @IsString()
  JWT_REFRESH_EXPIRES_IN: string = '7d';

  @IsOptional()
  @IsString()
  JWT_ISSUER?: string = 'multi-tenant-saas';

  // Legacy JWT secret (for backward compatibility)
  @IsOptional()
  @IsString()
  JWT_SECRET?: string;

  @IsOptional()
  @IsString()
  JWT_EXPIRES_IN?: string;

  // Security Configuration
  @IsNumber()
  @Min(1000)
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  THROTTLE_TTL: number = 60000;

  @IsNumber()
  @Min(1)
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  THROTTLE_LIMIT: number = 100;

  // CORS Configuration
  @IsString()
  CORS_ORIGIN: string = 'http://localhost:3000';

  @IsString()
  CORS_METHODS: string = 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS';

  // File Upload Configuration
  @IsNumber()
  @Min(1024)
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  MAX_FILE_SIZE: number = 10485760; // 10MB

  @IsString()
  UPLOAD_DEST: string = './uploads';

  // Swagger Configuration
  @IsString()
  SWAGGER_TITLE: string = 'Multi-Tenant SaaS API';

  @IsString()
  SWAGGER_DESCRIPTION: string = 'API for Multi-Tenant SaaS Boilerplate';

  @IsString()
  SWAGGER_VERSION: string = '1.0';

  // Email Configuration (Optional)
  @IsOptional()
  @IsString()
  EMAIL_PROVIDER?: string;

  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  SMTP_PORT?: number;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASS?: string;

  // Storage Configuration (Optional)
  @IsOptional()
  @IsString()
  STORAGE_PROVIDER?: string;

  @IsOptional()
  @IsString()
  AWS_ACCESS_KEY_ID?: string;

  @IsOptional()
  @IsString()
  AWS_SECRET_ACCESS_KEY?: string;

  @IsOptional()
  @IsString()
  AWS_REGION?: string;

  @IsOptional()
  @IsString()
  AWS_S3_BUCKET?: string;

  // Stripe Configuration (Optional)
  @IsOptional()
  @IsString()
  STRIPE_SECRET_KEY?: string;

  @IsOptional()
  @IsString()
  STRIPE_WEBHOOK_SECRET?: string;

  // Monitoring Configuration (Optional)
  @IsOptional()
  @IsUrl()
  SENTRY_DSN?: string;

  // Development helpers
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }: { value: string }) => value === 'true')
  ENABLE_API_DOCS?: boolean = true;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }: { value: string }) => value === 'true')
  ENABLE_CORS?: boolean = true;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }: { value: string }) => value === 'true')
  ENABLE_RATE_LIMITING?: boolean = true;

  /**
   * Check if the application is running in production
   */
  get isProduction(): boolean {
    return this.NODE_ENV === 'production';
  }

  /**
   * Check if the application is running in development
   */
  get isDevelopment(): boolean {
    return this.NODE_ENV === 'development';
  }

  /**
   * Check if the application is running in test mode
   */
  get isTest(): boolean {
    return this.NODE_ENV === 'test';
  }

  /**
   * Get the full API URL
   */
  get apiUrl(): string {
    const protocol = this.isProduction ? 'https' : 'http';
    return `${protocol}://${this.APP_HOST}:${this.APP_PORT}`;
  }

  /**
   * Get the API base path
   */
  get apiBasePath(): string {
    return `/${this.API_PREFIX}/${this.API_VERSION}`;
  }

  /**
   * Get Redis connection URL
   */
  get redisUrl(): string {
    const auth = this.REDIS_PASSWORD ? `:${this.REDIS_PASSWORD}@` : '';
    return `redis://${auth}${this.REDIS_HOST}:${this.REDIS_PORT}`;
  }
}
