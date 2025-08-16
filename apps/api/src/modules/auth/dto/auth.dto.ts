import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';

// Types from Prisma (mock for now)
export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

export enum UserRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  USER = 'USER',
  VIEWER = 'VIEWER',
}

/**
 * Authentication DTOs following NestJS rules: clean validation, proper typing
 */

/**
 * Login request DTO
 */
export class LoginDto {
  @ApiProperty({
    example: 'admin@demo-tenant.local',
    description: 'User email address',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'admin123!',
    description: 'User password',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password!: string;
}

/**
 * Register request DTO
 */
export class RegisterDto {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'User email address',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'SecurePassword123!',
    description: 'User password - must be at least 8 characters with uppercase, lowercase, number, and special character',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    },
  )
  password!: string;

  @ApiProperty({
    example: 'John',
    description: 'User first name',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName!: string;

  @ApiProperty({
    example: 'Doe',
    description: 'User last name',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName!: string;

  @ApiProperty({
    example: 'my-company',
    description: 'Tenant slug for organization',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Tenant slug must be lowercase, alphanumeric, and may contain hyphens',
  })
  tenantSlug!: string;

  @ApiProperty({
    example: 'My Company Inc.',
    description: 'Tenant/organization name',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  tenantName!: string;
}

/**
 * Forgot password request DTO
 */
export class ForgotPasswordDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email address to send reset link to',
  })
  @IsEmail()
  email!: string;
}

/**
 * Reset password request DTO
 */
export class ResetPasswordDto {
  @ApiProperty({
    example: 'reset-token-here',
    description: 'Password reset token from email',
  })
  @IsString()
  token!: string;

  @ApiProperty({
    example: 'NewSecurePassword123!',
    description: 'New password - must meet security requirements',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    },
  )
  newPassword!: string;
}

/**
 * Change password request DTO
 */
export class ChangePasswordDto {
  @ApiProperty({
    example: 'CurrentPassword123!',
    description: 'Current password',
  })
  @IsString()
  currentPassword!: string;

  @ApiProperty({
    example: 'NewSecurePassword123!',
    description: 'New password - must meet security requirements',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    },
  )
  newPassword!: string;
}

/**
 * Refresh token request DTO
 */
export class RefreshTokenDto {
  @ApiProperty({
    example: 'refresh-token-here',
    description: 'Refresh token',
  })
  @IsString()
  refreshToken!: string;
}

/**
 * Login response DTO
 */
export class LoginResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT access token',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'refresh-token-here',
    description: 'Refresh token for getting new access tokens',
  })
  refreshToken!: string;

  @ApiProperty({
    example: '3600',
    description: 'Access token expiration time in seconds',
  })
  expiresIn!: number;

  @ApiProperty({
    example: 'bearer',
    description: 'Token type',
  })
  tokenType: string = 'bearer';

@ApiProperty({
    description: 'User information',
    type: 'object',
    additionalProperties: true,
  })
  user!: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: string;
    emailVerified: boolean;
  };

  @ApiProperty({
    description: 'Current tenant information',
    type: 'object',
    additionalProperties: false,
    required: [],
  })
  tenant?: {
    id: string;
    slug: string;
    name: string;
    role: string;
  };
}

/**
 * Email verification request DTO
 */
export class VerifyEmailDto {
  @ApiProperty({
    example: 'verification-token-here',
    description: 'Email verification token',
  })
  @IsString()
  token!: string;
}

/**
 * Resend verification email DTO
 */
export class ResendVerificationDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email address to resend verification to',
  })
  @IsEmail()
  email!: string;
}

/**
 * JWT payload interface
 */
export interface JwtPayload {
  sub: string; // User ID
  email: string;
  tenantId?: string;
  role?: string;
  permissions?: string[];
  iat?: number;
  exp?: number;
}

/**
 * Request user interface (attached by guards)
 */
export interface RequestUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  emailVerified: boolean;
  tenantId?: string;
  role?: string;
  permissions?: string[];
}

/**
 * Authentication result interface
 */
export interface AuthResult {
  user: RequestUser;
  tenant?: {
    id: string;
    slug: string;
    name: string;
    role: string;
  };
}

/**
 * Token response interface - matches auth-responses.dto
 */
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

/**
 * Token pair interface
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Password validation result
 */
export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Security event types
 */
export enum SecurityEventType {
  LOGIN_SUCCESS = 'login_success',
  LOGIN_FAILED = 'login_failed',
  PASSWORD_CHANGED = 'password_changed',
  PASSWORD_RESET_REQUESTED = 'password_reset_requested',
  PASSWORD_RESET_COMPLETED = 'password_reset_completed',
  EMAIL_VERIFIED = 'email_verified',
  ACCOUNT_LOCKED = 'account_locked',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
}
