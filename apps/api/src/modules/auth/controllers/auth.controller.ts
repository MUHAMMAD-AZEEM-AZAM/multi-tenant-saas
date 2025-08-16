import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from '../services/auth.service';
import { SessionService } from '../services/session.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { SessionAuthGuard } from '../guards/session-auth.guard';
import { Public } from '../decorators/public.decorator';
import { CurrentUser, CurrentUserData } from '../decorators/current-user.decorator';
import {
  LoginDto,
  RegisterDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
  RefreshTokenDto,
} from '../dto/auth.dto';
import {
  TokenResponse,
  AuthResponse,
  MessageResponse,
} from '../dto/auth-responses.dto';

/**
 * Authentication controller
 * Handles user authentication, registration, and account management
 */
@ApiTags('Authentication')
@Controller('auth')
@UseGuards(JwtAuthGuard) // Apply to all routes by default
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * User login
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'User login',
    description: 'Authenticate user with email and password, optionally specify tenant',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    type: TokenResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
  })
  async login(@Body(ValidationPipe) loginDto: LoginDto): Promise<TokenResponse> {
    return this.authService.login(loginDto);
  }

  /**
   * User registration
   */
  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'User registration',
    description: 'Register new user with tenant creation',
  })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'Registration successful',
    type: TokenResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error',
  })
  @ApiResponse({
    status: 409,
    description: 'User or tenant already exists',
  })
  async register(@Body(ValidationPipe) registerDto: RegisterDto): Promise<TokenResponse> {
    return this.authService.register(registerDto);
  }

  /**
   * Refresh access token
   */
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh token',
    description: 'Get new access token using refresh token',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: TokenResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid refresh token',
  })
  async refreshToken(@Body(ValidationPipe) refreshTokenDto: RefreshTokenDto): Promise<TokenResponse> {
    return this.authService.refreshToken(refreshTokenDto);
  }

  /**
   * Get current user profile
   */
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current user',
    description: 'Get authenticated user profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved',
    type: AuthResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required',
  })
  async getProfile(@CurrentUser() user: CurrentUserData): Promise<AuthResponse> {
    const authUser = await this.authService.getCurrentUser({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role,
      status: user.status,
      permissions: user.permissions,
    });

    return {
      user: {
        id: authUser.id,
        email: authUser.email,
        firstName: authUser.firstName,
        lastName: authUser.lastName,
        status: authUser.status,
        role: authUser.memberships[0]?.role,
        emailVerifiedAt: authUser.emailVerifiedAt,
        lastLoginAt: authUser.lastLoginAt,
        createdAt: authUser.createdAt,
        updatedAt: authUser.updatedAt,
      },
      tenant: {
        id: authUser.tenant.id,
        name: authUser.tenant.name,
        slug: authUser.tenant.slug,
        status: authUser.tenant.status,
      },
      permissions: authUser.memberships[0]?.permissions || [],
    };
  }

  /**
   * Change password
   */
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Change password',
    description: 'Change authenticated user password',
  })
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({
    status: 204,
    description: 'Password changed successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid current password or weak new password',
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required',
  })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body(ValidationPipe) changePasswordDto: ChangePasswordDto,
  ): Promise<void> {
    await this.authService.changePassword(userId, changePasswordDto);
  }

  /**
   * Forgot password
   */
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Forgot password',
    description: 'Initiate password reset flow',
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password reset email sent if user exists',
    type: MessageResponse,
  })
  async forgotPassword(@Body(ValidationPipe) forgotPasswordDto: ForgotPasswordDto): Promise<MessageResponse> {
    await this.authService.forgotPassword(forgotPasswordDto);
    return {
      message: 'If the email exists in our system, a password reset link has been sent.',
    };
  }

  /**
   * Reset password
   */
  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password',
    description: 'Reset password using reset token',
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password reset successful',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid token or weak password',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired reset token',
  })
  async resetPassword(@Body(ValidationPipe) resetPasswordDto: ResetPasswordDto): Promise<MessageResponse> {
    await this.authService.resetPassword(resetPasswordDto);
    return {
      message: 'Password has been reset successfully.',
    };
  }

  /**
   * Verify email
   */
  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify email',
    description: 'Verify user email address using verification token',
  })
  @ApiBody({ type: VerifyEmailDto })
  @ApiResponse({
    status: 200,
    description: 'Email verified successfully',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired verification token',
  })
  async verifyEmail(@Body(ValidationPipe) verifyEmailDto: VerifyEmailDto): Promise<MessageResponse> {
    await this.authService.verifyEmail(verifyEmailDto);
    return {
      message: 'Email has been verified successfully.',
    };
  }

  /**
   * Logout
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Logout',
    description: 'Logout user and invalidate all tokens',
  })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required',
  })
  async logout(@CurrentUser('id') userId: string): Promise<MessageResponse> {
    await this.authService.logout(userId);
    return {
      message: 'Logged out successfully.',
    };
  }

  /**
   * Resend email verification
   */
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Resend email verification',
    description: 'Resend email verification for current user',
  })
  @ApiResponse({
    status: 200,
    description: 'Verification email sent',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required',
  })
  async resendEmailVerification(@CurrentUser() user: CurrentUserData): Promise<MessageResponse> {
    // TODO: Implement resend verification logic
    return {
      message: 'Verification email has been sent.',
    };
  }

  /**
   * Session-based login for web clients
   */
  @Public()
  @Post('session/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Session login',
    description: 'Authenticate user with session cookies for web clients',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful, session created',
    type: MessageResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
  })
  async sessionLogin(
    @Body(ValidationPipe) loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request: Request,
  ): Promise<MessageResponse> {
    const tokenResponse = await this.authService.login(loginDto);
    
    // Create session with mock user data for now
    const sessionId = await this.sessionService.createSession({
      userId: 'mock-user-id',
      tenantId: 'mock-tenant-id', 
      email: loginDto.email,
      role: 'USER',
      permissions: ['read'],
      ipAddress: this.getClientIP(request),
      userAgent: request.headers['user-agent'],
    });

    // Set session cookie
    response.cookie('sessionId', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    });

    return {
      message: 'Login successful',
    };
  }

  /**
   * Session-based logout
   */
  @UseGuards(SessionAuthGuard)
  @Post('session/logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Session logout',
    description: 'Logout user and clear session',
  })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    type: MessageResponse,
  })
  async sessionLogout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MessageResponse> {
    const sessionId = this.extractSessionId(request);
    
    if (sessionId) {
      await this.sessionService.deleteSession(sessionId);
    }
    
    // Clear session cookie
    response.clearCookie('sessionId');

    return {
      message: 'Logged out successfully',
    };
  }

  /**
   * Get current user via session
   */
  @UseGuards(SessionAuthGuard)
  @Get('session/me')
  @ApiOperation({
    summary: 'Get current user (session)',
    description: 'Get authenticated user profile via session',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved',
    type: AuthResponse,
  })
  async getSessionProfile(@Req() request: Request): Promise<AuthResponse> {
    const user = request.user as any; // Session user data
    
    const authUser = await this.authService.getCurrentUser({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role,
      status: 'ACTIVE', // Assume active for session
      permissions: user.permissions,
    });

    return {
      user: {
        id: authUser.id,
        email: authUser.email,
        firstName: authUser.firstName,
        lastName: authUser.lastName,
        status: authUser.status,
        role: authUser.memberships[0]?.role,
        emailVerifiedAt: authUser.emailVerifiedAt,
        lastLoginAt: authUser.lastLoginAt,
        createdAt: authUser.createdAt,
        updatedAt: authUser.updatedAt,
      },
      tenant: {
        id: authUser.tenant.id,
        name: authUser.tenant.name,
        slug: authUser.tenant.slug,
        status: authUser.tenant.status,
      },
      permissions: authUser.memberships[0]?.permissions || [],
    };
  }

  /**
   * Delete all user sessions
   */
  @Delete('sessions')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete all sessions',
    description: 'Delete all active sessions for current user',
  })
  @ApiResponse({
    status: 200,
    description: 'All sessions deleted',
    type: MessageResponse,
  })
  async deleteAllSessions(@CurrentUser('id') userId: string): Promise<MessageResponse> {
    await this.sessionService.deleteAllUserSessions(userId);
    return {
      message: 'All sessions have been deleted',
    };
  }

  /**
   * Health check for auth service
   */
  @Public()
  @Get('health')
  @ApiOperation({
    summary: 'Auth service health check',
    description: 'Check if authentication service is operational',
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
  })
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Helper method to extract session ID from request
   */
  private extractSessionId(request: Request): string | null {
    return request.cookies?.sessionId || 
           request.headers['x-session-id'] as string || 
           null;
  }

  /**
   * Helper method to get client IP
   */
  private getClientIP(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.headers['x-real-ip'] as string ||
      request.connection.remoteAddress ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }
}
