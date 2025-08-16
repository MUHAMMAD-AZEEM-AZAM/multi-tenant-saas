import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  IsHexColor,
  IsTimeZone,
  IsLocale,
  MinLength,
  MaxLength,
  Matches,
  IsBoolean,
  IsUUID,
  IsUrl,
} from 'class-validator';
import { TenantStatus } from '@prisma/client';

/**
 * Tenant DTOs for the Tenant Management Module
 * Following NestJS rules: clean validation, proper typing, Swagger docs
 */

/**
 * Create tenant request DTO
 */
export class CreateTenantDto {
  @ApiProperty({
    example: 'acme-corp',
    description: 'Unique tenant slug (lowercase, alphanumeric, hyphens)',
    minLength: 3,
    maxLength: 50,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase, alphanumeric, and may contain hyphens',
  })
  @Transform(({ value }) => value?.toLowerCase().trim())
  slug!: string;

  @ApiProperty({
    example: 'Acme Corporation',
    description: 'Tenant display name',
    minLength: 2,
    maxLength: 255,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  @Transform(({ value }) => value?.trim())
  name!: string;

  @ApiPropertyOptional({
    example: 'Leading provider of innovative solutions',
    description: 'Tenant description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/logo.png',
    description: 'URL to tenant logo',
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional({
    example: '#007bff',
    description: 'Primary brand color (hex)',
  })
  @IsOptional()
  @IsHexColor()
  primaryColor?: string;

  @ApiPropertyOptional({
    example: '#6c757d',
    description: 'Secondary brand color (hex)',
  })
  @IsOptional()
  @IsHexColor()
  secondaryColor?: string;

  @ApiPropertyOptional({
    example: 'America/New_York',
    description: 'Tenant timezone',
    default: 'UTC',
  })
  @IsOptional()
  @IsTimeZone()
  timezone?: string = 'UTC';

  @ApiPropertyOptional({
    example: 'en-US',
    description: 'Tenant locale',
    default: 'en',
  })
  @IsOptional()
  @IsLocale()
  locale?: string = 'en';

  @ApiPropertyOptional({
    description: 'Additional tenant metadata',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Tenant settings configuration',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;
}

/**
 * Update tenant request DTO
 */
export class UpdateTenantDto {
  @ApiPropertyOptional({
    example: 'Acme Corporation Ltd.',
    description: 'Tenant display name',
    minLength: 2,
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({
    example: 'Leading provider of innovative solutions worldwide',
    description: 'Tenant description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    enum: TenantStatus,
    description: 'Tenant status',
  })
  @IsOptional()
  @IsEnum(TenantStatus)
  status?: TenantStatus;

  @ApiPropertyOptional({
    example: 'https://example.com/new-logo.png',
    description: 'URL to tenant logo',
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional({
    example: '#28a745',
    description: 'Primary brand color (hex)',
  })
  @IsOptional()
  @IsHexColor()
  primaryColor?: string;

  @ApiPropertyOptional({
    example: '#ffc107',
    description: 'Secondary brand color (hex)',
  })
  @IsOptional()
  @IsHexColor()
  secondaryColor?: string;

  @ApiPropertyOptional({
    example: 'Europe/London',
    description: 'Tenant timezone',
  })
  @IsOptional()
  @IsTimeZone()
  timezone?: string;

  @ApiPropertyOptional({
    example: 'en-GB',
    description: 'Tenant locale',
  })
  @IsOptional()
  @IsLocale()
  locale?: string;

  @ApiPropertyOptional({
    description: 'Additional tenant metadata',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Tenant settings configuration',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;
}

/**
 * Tenant response DTO
 */
export class TenantResponseDto {
  @ApiProperty({
    example: 'uuid-here',
    description: 'Tenant unique identifier',
  })
  id!: string;

  @ApiProperty({
    example: 'acme-corp',
    description: 'Tenant unique slug',
  })
  slug!: string;

  @ApiProperty({
    example: 'Acme Corporation',
    description: 'Tenant display name',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Leading provider of innovative solutions',
    description: 'Tenant description',
  })
  description?: string;

  @ApiProperty({
    enum: TenantStatus,
    description: 'Tenant status',
  })
  status!: TenantStatus;

  @ApiPropertyOptional({
    example: 'https://example.com/logo.png',
    description: 'URL to tenant logo',
  })
  logoUrl?: string;

  @ApiPropertyOptional({
    example: '#007bff',
    description: 'Primary brand color',
  })
  primaryColor?: string;

  @ApiPropertyOptional({
    example: '#6c757d',
    description: 'Secondary brand color',
  })
  secondaryColor?: string;

  @ApiProperty({
    example: 'UTC',
    description: 'Tenant timezone',
  })
  timezone!: string;

  @ApiProperty({
    example: 'en',
    description: 'Tenant locale',
  })
  locale!: string;

  @ApiPropertyOptional({
    description: 'Additional tenant metadata',
  })
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Tenant settings',
  })
  settings?: Record<string, any>;

  @ApiProperty({
    example: '2023-01-01T00:00:00Z',
    description: 'Creation timestamp',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2023-01-01T00:00:00Z',
    description: 'Last update timestamp',
  })
  updatedAt!: Date;

  @ApiPropertyOptional({
    example: null,
    description: 'Soft deletion timestamp',
  })
  deletedAt?: Date;
}

/**
 * Tenant list response DTO
 */
export class TenantListResponseDto {
  @ApiProperty({
    type: [TenantResponseDto],
    description: 'List of tenants',
  })
  tenants!: TenantResponseDto[];

  @ApiProperty({
    example: 10,
    description: 'Total number of tenants',
  })
  total!: number;

  @ApiProperty({
    example: 1,
    description: 'Current page',
  })
  page!: number;

  @ApiProperty({
    example: 10,
    description: 'Items per page',
  })
  limit!: number;

  @ApiProperty({
    example: 1,
    description: 'Total pages',
  })
  totalPages!: number;
}

/**
 * Add custom domain DTO
 */
export class AddTenantDomainDto {
  @ApiProperty({
    example: 'custom.example.com',
    description: 'Custom domain for the tenant',
  })
  @IsString()
  @Matches(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, {
    message: 'Domain must be a valid domain name',
  })
  @Transform(({ value }) => value?.toLowerCase().trim())
  domain!: string;
}

/**
 * Tenant domain response DTO
 */
export class TenantDomainResponseDto {
  @ApiProperty({
    example: 'uuid-here',
    description: 'Domain record ID',
  })
  id!: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Tenant ID',
  })
  tenantId!: string;

  @ApiProperty({
    example: 'custom.example.com',
    description: 'Custom domain',
  })
  domain!: string;

  @ApiProperty({
    example: true,
    description: 'Whether domain is verified',
  })
  isVerified!: boolean;

  @ApiPropertyOptional({
    example: 'verification-token-here',
    description: 'Domain verification token',
  })
  verificationToken?: string;

  @ApiProperty({
    example: '2023-01-01T00:00:00Z',
    description: 'Creation timestamp',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2023-01-01T00:00:00Z',
    description: 'Last update timestamp',
  })
  updatedAt!: Date;
}

/**
 * Tenant context interface
 */
export interface TenantContext {
  id: string;
  slug: string;
  name: string;
  status: TenantStatus;
  timezone: string;
  locale: string;
  metadata?: Record<string, any>;
  settings?: Record<string, any>;
}

/**
 * Tenant discovery result
 */
export interface TenantDiscovery {
  tenant: TenantContext | null;
  source: 'subdomain' | 'domain' | 'header' | 'jwt';
  identifier: string;
}
