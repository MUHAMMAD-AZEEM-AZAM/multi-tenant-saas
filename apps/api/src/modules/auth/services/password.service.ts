import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { CustomLogger } from '@/common/logging/logger.service';
import { PasswordValidationResult } from '../dto/auth.dto';

/**
 * Password service with Argon2 hashing and security validation
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class PasswordService {
  private readonly argonOptions: argon2.Options = {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MB
    timeCost: 3, // 3 iterations
    parallelism: 4, // 4 parallel threads
    hashLength: 32, // 32 bytes output
  };

  constructor(private readonly logger: CustomLogger) {}

  /**
   * Hash a password using Argon2
   */
  async hashPassword(password: string): Promise<string> {
    try {
      const salt = randomBytes(32);
      const hash = await argon2.hash(password, {
        ...this.argonOptions,
        salt,
      });

      this.logger.debug('Password hashed successfully', {
        type: 'password_hash',
        algorithm: 'argon2id',
      });

      return hash;
    } catch (error) {
      this.logger.error('Password hashing failed', (error as Error).stack);
      throw new Error('Password hashing failed');
    }
  }

  /**
   * Verify a password against its hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      const isValid = await argon2.verify(hash, password);
      
      this.logger.debug('Password verification completed', {
        type: 'password_verify',
        isValid,
      });

      return isValid;
    } catch (error) {
      this.logger.error('Password verification failed', (error as Error).stack);
      return false;
    }
  }

  /**
   * Validate password strength
   */
  validatePasswordStrength(password: string): PasswordValidationResult {
    const errors: string[] = [];

    // Minimum length
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    // Maximum length
    if (password.length > 100) {
      errors.push('Password must be no more than 100 characters long');
    }

    // Must contain lowercase letter
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    // Must contain uppercase letter
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    // Must contain number
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    // Must contain special character
    if (!/[@$!%*?&]/.test(password)) {
      errors.push('Password must contain at least one special character (@$!%*?&)');
    }

    // Common weak passwords
    const weakPasswords = [
      'password', 'password123', '123456789', 'qwerty123',
      'admin123', 'letmein123', 'welcome123', 'password!',
    ];
    
    if (weakPasswords.some(weak => password.toLowerCase().includes(weak.toLowerCase()))) {
      errors.push('Password contains common weak patterns');
    }

    // Sequential characters
    if (this.hasSequentialCharacters(password)) {
      errors.push('Password should not contain sequential characters');
    }

    // Repeated characters
    if (this.hasRepeatedCharacters(password)) {
      errors.push('Password should not have too many repeated characters');
    }

    const isValid = errors.length === 0;

    if (!isValid) {
      this.logger.warn('Password validation failed', {
        type: 'password_validation',
        errors: errors.length,
      });
    }

    return {
      isValid,
      errors,
    };
  }

  /**
   * Generate a secure random password
   */
  generateSecurePassword(length: number = 16): string {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const special = '@$!%*?&';
    
    const allChars = lowercase + uppercase + numbers + special;
    
    // Ensure at least one character from each category
    let password = '';
    password += this.getRandomChar(lowercase);
    password += this.getRandomChar(uppercase);
    password += this.getRandomChar(numbers);
    password += this.getRandomChar(special);
    
    // Fill the rest randomly
    for (let i = 4; i < length; i++) {
      password += this.getRandomChar(allChars);
    }
    
    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('');
  }

  /**
   * Generate a password reset token
   */
  generatePasswordResetToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Generate an email verification token
   */
  generateEmailVerificationToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Check if password hash needs rehashing (for security upgrades)
   */
  async needsRehashing(hash: string): Promise<boolean> {
    try {
      // Check if the hash was created with current options
      // This is a simplified check - in production, you might store version info
      return !hash.includes('$argon2id$v=19$');
    } catch (error) {
      this.logger.warn('Could not determine if password needs rehashing', {
        error: (error as Error).message,
      });
      return false;
    }
  }

  /**
   * Calculate password strength score (0-100)
   */
  calculatePasswordScore(password: string): number {
    let score = 0;

    // Length bonus
    score += Math.min(password.length * 2, 25);

    // Character variety bonus
    if (/[a-z]/.test(password)) score += 5;
    if (/[A-Z]/.test(password)) score += 5;
    if (/\d/.test(password)) score += 5;
    if (/[@$!%*?&]/.test(password)) score += 10;
    if (/[^a-zA-Z0-9@$!%*?&]/.test(password)) score += 5; // Other special chars

    // Length bonus for very long passwords
    if (password.length > 12) score += 10;
    if (password.length > 16) score += 10;

    // Penalty for common patterns
    if (this.hasSequentialCharacters(password)) score -= 10;
    if (this.hasRepeatedCharacters(password)) score -= 10;

    // Penalty for dictionary words (simplified)
    const commonWords = ['password', 'admin', 'user', 'login', 'welcome'];
    if (commonWords.some(word => password.toLowerCase().includes(word))) {
      score -= 20;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Get password strength label
   */
  getPasswordStrengthLabel(score: number): string {
    if (score < 30) return 'Weak';
    if (score < 60) return 'Fair';
    if (score < 80) return 'Good';
    return 'Strong';
  }

  /**
   * Private helper to check for sequential characters
   */
  private hasSequentialCharacters(password: string): boolean {
    const sequences = ['123', 'abc', 'qwe', '789', 'xyz'];
    return sequences.some(seq => 
      password.toLowerCase().includes(seq) ||
      password.toLowerCase().includes(seq.split('').reverse().join(''))
    );
  }

  /**
   * Private helper to check for repeated characters
   */
  private hasRepeatedCharacters(password: string): boolean {
    // Check for 3 or more consecutive identical characters
    return /(.)\1{2,}/.test(password);
  }

  /**
   * Private helper to get random character from string
   */
  private getRandomChar(chars: string): string {
    const randomIndex = Math.floor(Math.random() * chars.length);
    return chars[randomIndex] || 'a'; // Fallback character
  }

  /**
   * Securely compare two strings (timing-safe)
   */
  secureCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return result === 0;
  }

  /**
   * Generate a secure random string for tokens
   */
  generateSecureToken(length: number = 32): string {
    return randomBytes(length).toString('hex');
  }
}
