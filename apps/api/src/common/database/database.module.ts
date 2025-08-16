import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Database module
 * Provides database connectivity and services
 */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
