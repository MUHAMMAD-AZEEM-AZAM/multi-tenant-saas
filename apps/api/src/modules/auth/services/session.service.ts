import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { randomBytes } from 'crypto';
import { CustomLogger } from '@/common/logging/logger.service';

export interface SessionData {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
  permissions: string[];
  createdAt: Date;
  lastAccessedAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Session service for web-based authentication
 * Manages Redis-backed sessions for web clients
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class SessionService {
  private readonly redis: Redis;
  private readonly sessionPrefix = 'session:';
  private readonly sessionTTL: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: CustomLogger,
  ) {
    // Initialize Redis connection
    this.redis = new Redis({
      host: this.configService.get('REDIS_HOST', 'localhost'),
      port: this.configService.get('REDIS_PORT', 6379),
      password: this.configService.get('REDIS_PASSWORD'),
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    // Session TTL in seconds (default 24 hours)
    this.sessionTTL = this.configService.get('SESSION_TTL', 86400);

    this.redis.on('error', (error: Error) => {
      this.logger.error('Redis connection error', error.stack);
    });
  }

  /**
   * Create a new session
   */
  async createSession(sessionData: Omit<SessionData, 'createdAt' | 'lastAccessedAt'>): Promise<string> {
    try {
      const sessionId = this.generateSessionId();
      const sessionKey = this.getSessionKey(sessionId);

      const session: SessionData = {
        ...sessionData,
        createdAt: new Date(),
        lastAccessedAt: new Date(),
      };

      await this.redis.setex(sessionKey, this.sessionTTL, JSON.stringify(session));

      this.logger.debug('Session created', {
        type: 'session_created',
        sessionId,
        userId: sessionData.userId,
        tenantId: sessionData.tenantId,
      });

      return sessionId;
    } catch (error) {
      this.logger.error('Failed to create session', (error as Error).stack);
      throw new Error('Session creation failed');
    }
  }

  /**
   * Get session data by session ID
   */
  async getSession(sessionId: string): Promise<SessionData | null> {
    try {
      const sessionKey = this.getSessionKey(sessionId);
      const sessionData = await this.redis.get(sessionKey);

      if (!sessionData) {
        return null;
      }

      const session: SessionData = JSON.parse(sessionData);
      
      // Update last accessed time
      session.lastAccessedAt = new Date();
      await this.redis.setex(sessionKey, this.sessionTTL, JSON.stringify(session));

      this.logger.debug('Session retrieved', {
        type: 'session_retrieved',
        sessionId,
        userId: session.userId,
        tenantId: session.tenantId,
      });

      return session;
    } catch (error) {
      this.logger.error('Failed to get session', (error as Error).stack);
      return null;
    }
  }

  /**
   * Update session data
   */
  async updateSession(sessionId: string, updates: Partial<SessionData>): Promise<boolean> {
    try {
      const sessionKey = this.getSessionKey(sessionId);
      const existingSession = await this.getSession(sessionId);

      if (!existingSession) {
        return false;
      }

      const updatedSession: SessionData = {
        ...existingSession,
        ...updates,
        lastAccessedAt: new Date(),
      };

      await this.redis.setex(sessionKey, this.sessionTTL, JSON.stringify(updatedSession));

      this.logger.debug('Session updated', {
        type: 'session_updated',
        sessionId,
        userId: existingSession.userId,
        tenantId: existingSession.tenantId,
      });

      return true;
    } catch (error) {
      this.logger.error('Failed to update session', (error as Error).stack);
      return false;
    }
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      const sessionKey = this.getSessionKey(sessionId);
      const result = await this.redis.del(sessionKey);

      this.logger.debug('Session deleted', {
        type: 'session_deleted',
        sessionId,
        success: result > 0,
      });

      return result > 0;
    } catch (error) {
      this.logger.error('Failed to delete session', (error as Error).stack);
      return false;
    }
  }

  /**
   * Delete all sessions for a user
   */
  async deleteAllUserSessions(userId: string): Promise<boolean> {
    try {
      const pattern = `${this.sessionPrefix}*`;
      const keys = await this.redis.keys(pattern);
      
      let deletedCount = 0;
      for (const key of keys) {
        const sessionData = await this.redis.get(key);
        if (sessionData) {
          const session: SessionData = JSON.parse(sessionData);
          if (session.userId === userId) {
            await this.redis.del(key);
            deletedCount++;
          }
        }
      }

      this.logger.info('All user sessions deleted', {
        type: 'user_sessions_deleted',
        userId,
        deletedCount,
      });

      return true;
    } catch (error) {
      this.logger.error('Failed to delete user sessions', (error as Error).stack);
      return false;
    }
  }

  /**
   * Validate and refresh session
   */
  async validateSession(sessionId: string): Promise<SessionData> {
    const session = await this.getSession(sessionId);
    
    if (!session) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    // Check if session is expired (additional check beyond Redis TTL)
    const maxAge = this.configService.get('SESSION_MAX_AGE', 86400000); // 24 hours in ms
    const sessionAge = Date.now() - new Date(session.createdAt).getTime();
    
    if (sessionAge > maxAge) {
      await this.deleteSession(sessionId);
      throw new UnauthorizedException('Session expired');
    }

    return session;
  }

  /**
   * Clean up expired sessions (can be called periodically)
   */
  async cleanupExpiredSessions(): Promise<void> {
    try {
      const pattern = `${this.sessionPrefix}*`;
      const keys = await this.redis.keys(pattern);
      
      let cleanedCount = 0;
      const maxAge = this.configService.get('SESSION_MAX_AGE', 86400000);
      
      for (const key of keys) {
        const sessionData = await this.redis.get(key);
        if (sessionData) {
          const session: SessionData = JSON.parse(sessionData);
          const sessionAge = Date.now() - new Date(session.createdAt).getTime();
          
          if (sessionAge > maxAge) {
            await this.redis.del(key);
            cleanedCount++;
          }
        }
      }

      this.logger.info('Session cleanup completed', {
        type: 'session_cleanup',
        cleanedCount,
        totalChecked: keys.length,
      });
    } catch (error) {
      this.logger.error('Session cleanup failed', (error as Error).stack);
    }
  }

  /**
   * Get session statistics
   */
  async getSessionStats(): Promise<{ totalSessions: number; activeSessions: number }> {
    try {
      const pattern = `${this.sessionPrefix}*`;
      const keys = await this.redis.keys(pattern);
      
      let activeSessions = 0;
      const recentThreshold = Date.now() - (15 * 60 * 1000); // 15 minutes
      
      for (const key of keys) {
        const sessionData = await this.redis.get(key);
        if (sessionData) {
          const session: SessionData = JSON.parse(sessionData);
          if (new Date(session.lastAccessedAt).getTime() > recentThreshold) {
            activeSessions++;
          }
        }
      }

      return {
        totalSessions: keys.length,
        activeSessions,
      };
    } catch (error) {
      this.logger.error('Failed to get session stats', (error as Error).stack);
      return { totalSessions: 0, activeSessions: 0 };
    }
  }

  /**
   * Generate a secure session ID
   */
  private generateSessionId(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Get Redis key for session
   */
  private getSessionKey(sessionId: string): string {
    return `${this.sessionPrefix}${sessionId}`;
  }

  /**
   * Cleanup method for graceful shutdown
   */
  async onModuleDestroy(): Promise<void> {
    try {
      await this.redis.disconnect();
      this.logger.log('Redis connection closed');
    } catch (error) {
      this.logger.error('Error closing Redis connection', (error as Error).stack);
    }
  }
}
