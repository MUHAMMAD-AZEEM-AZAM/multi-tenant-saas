import { Module } from '@nestjs/common';
import { CustomLogger } from './logger.service';

/**
 * Logging module
 * Provides structured logging services
 */
@Module({
  providers: [CustomLogger],
  exports: [CustomLogger],
})
export class LoggingModule {}
