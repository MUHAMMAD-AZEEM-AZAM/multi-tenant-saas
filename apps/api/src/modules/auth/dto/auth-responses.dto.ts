import { ApiProperty } from '@nestjs/swagger';

/**
 * Token response DTO
 */
export class TokenResponse {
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
    example: 'Bearer',
    description: 'Token type',
  })
  tokenType!: string;

  @ApiProperty({
    example: 900,
    description: 'Access token expiration time in seconds',
  })
  expiresIn!: number;

  @ApiProperty({
    description: 'Access token expiration timestamp',
  })
  accessTokenExpiresAt!: Date;

  @ApiProperty({
    description: 'Refresh token expiration timestamp',
  })
  refreshTokenExpiresAt!: Date;
}

/**
 * Auth response with user and tenant info
 */
export class AuthResponse {
  @ApiProperty({
    description: 'User information',
    type: 'object',
    additionalProperties: false,
  })
  user!: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: string;
    role?: string;
    emailVerifiedAt?: Date;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  @ApiProperty({
    description: 'Current tenant information',
    type: 'object',
    additionalProperties: false,
  })
  tenant!: {
    id: string;
    name: string;
    slug: string;
    status: string;
  };

  @ApiProperty({
    description: 'User permissions',
    type: [String],
  })
  permissions!: string[];
}

/**
 * Generic message response
 */
export class MessageResponse {
  @ApiProperty({
    example: 'Operation completed successfully',
    description: 'Response message',
  })
  message!: string;
}
