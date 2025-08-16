import { Injectable, LoggerService, Scope } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

/**
 * Context interface for structured logging
 */
export interface LogContext {
  correlationId?: string;
  tenantId?: string;
  userId?: string;
  userAgent?: string;
  ipAddress?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  [key: string]: unknown;
}

/**
 * Log level enumeration
 */
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

/**
 * Structured log entry
 */
export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context: LogContext;
  module?: string;
  stack?: string;
}

/**
 * Custom logger service with structured logging and correlation IDs
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable({ scope: Scope.DEFAULT })
export class CustomLogger implements LoggerService {
  private readonly asyncLocalStorage = new AsyncLocalStorage<LogContext>();
  private readonly isDevelopment = process.env.NODE_ENV === 'development';

  /**
   * Set context for the current request
   */
  setContext(context: LogContext): void {
    const existingContext = this.asyncLocalStorage.getStore() || {};
    this.asyncLocalStorage.enterWith({ ...existingContext, ...context });
  }

  /**
   * Run a function with specific context
   */
  runWithContext<T>(context: LogContext, fn: () => T): T {
    const existingContext = this.asyncLocalStorage.getStore() || {};
    return this.asyncLocalStorage.run({ ...existingContext, ...context }, fn);
  }

  /**
   * Get the current context
   */
  getContext(): LogContext {
    return this.asyncLocalStorage.getStore() || {};
  }

  /**
   * Log an error message
   */
  error(message: string, stack?: string, context?: LogContext): void {
    this.log(LogLevel.ERROR, message, { ...context, stack });
  }

  /**
   * Log a warning message
   */
  warn(message: string, context?: LogContext): void {
    this.log(LogLevel.WARN, message, context);
  }

  /**
   * Log an info message
   */
  info(message: string, context?: LogContext): void {
    this.log(LogLevel.INFO, message, context);
  }

  /**
   * Log messages with overloaded signatures
   */
  log(message: string, context?: LogContext): void;
  log(level: LogLevel, message: string, context?: LogContext): void;
  log(levelOrMessage: string | LogLevel, messageOrContext?: string | LogContext, context?: LogContext): void {
    if (typeof levelOrMessage === 'string' && typeof messageOrContext !== 'string') {
      // log(message, context) signature
      this.writeLog(LogLevel.INFO, levelOrMessage, messageOrContext);
    } else if (typeof levelOrMessage === 'string' && typeof messageOrContext === 'string') {
      // log(level, message, context) signature
      this.writeLog(levelOrMessage as LogLevel, messageOrContext, context);
    }
  }

  /**
   * Log a debug message (only in development)
   */
  debug(message: string, context?: LogContext): void {
    if (this.isDevelopment) {
      this.log(LogLevel.DEBUG, message, context);
    }
  }

  /**
   * Log a verbose message (alias for debug)
   */
  verbose(message: string, context?: LogContext): void {
    this.debug(message, context);
  }

  /**
   * Write structured log entry
   */
  private writeLog(level: LogLevel, message: string, additionalContext?: LogContext): void {
    const currentContext = this.getContext();
    const context = { ...currentContext, ...additionalContext };

    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
    };

    // Remove undefined/null values for cleaner logs
    this.cleanContext(logEntry.context);

    if (this.isDevelopment) {
      this.writeColoredConsoleLog(logEntry);
    } else {
      this.writeJsonLog(logEntry);
    }
  }

  /**
   * Write colored console log for development
   */
  private writeColoredConsoleLog(entry: LogEntry): void {
    const colors = {
      [LogLevel.ERROR]: '\x1b[31m', // Red
      [LogLevel.WARN]: '\x1b[33m',  // Yellow
      [LogLevel.INFO]: '\x1b[36m',  // Cyan
      [LogLevel.DEBUG]: '\x1b[37m', // White
    };

    const reset = '\x1b[0m';
    const color = colors[entry.level] || colors[LogLevel.INFO];
    
    const prefix = `${color}[${entry.level.toUpperCase()}]${reset}`;
    const timestamp = `${entry.timestamp}`;
    const correlation = entry.context.correlationId ? ` [${entry.context.correlationId}]` : '';
    const tenant = entry.context.tenantId ? ` [tenant:${entry.context.tenantId}]` : '';
    
    const contextStr = Object.keys(entry.context).length > 0 
      ? `\n  Context: ${JSON.stringify(entry.context, null, 2)}`
      : '';

    console.log(`${prefix} ${timestamp}${correlation}${tenant} ${entry.message}${contextStr}`);
    
    if (entry.context.stack) {
      console.log(`  Stack: ${entry.context.stack}`);
    }
  }

  /**
   * Write JSON log for production
   */
  private writeJsonLog(entry: LogEntry): void {
    console.log(JSON.stringify(entry));
  }

  /**
   * Clean context by removing undefined/null values
   */
  private cleanContext(context: LogContext): void {
    Object.keys(context).forEach(key => {
      if (context[key] === undefined || context[key] === null) {
        delete context[key];
      }
    });
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: LogContext): CustomLogger {
    const childLogger = new CustomLogger();
    const currentContext = this.getContext();
    childLogger.setContext({ ...currentContext, ...additionalContext });
    return childLogger;
  }

  /**
   * Log HTTP request
   */
  logHttpRequest(req: {
    method: string;
    url: string;
    userAgent?: string;
    ip?: string;
  }, context?: LogContext): void {
    this.log(LogLevel.INFO, `${req.method} ${req.url}`, {
      ...context,
      method: req.method,
      url: req.url,
      userAgent: req.userAgent,
      ipAddress: req.ip,
      type: 'http_request',
    });
  }

  /**
   * Log HTTP response
   */
  logHttpResponse(req: {
    method: string;
    url: string;
  }, res: {
    statusCode: number;
  }, duration: number, context?: LogContext): void {
    const level = res.statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO;
    
    this.log(level, `${req.method} ${req.url} ${res.statusCode} - ${duration}ms`, {
      ...context,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      type: 'http_response',
    });
  }

  /**
   * Log database operation
   */
  logDatabaseOperation(operation: string, table: string, duration: number, context?: LogContext): void {
    this.debug(`DB ${operation} on ${table} - ${duration}ms`, {
      ...context,
      operation,
      table,
      duration,
      type: 'database',
    });
  }

  /**
   * Log business event
   */
  logBusinessEvent(event: string, data?: Record<string, unknown>, context?: LogContext): void {
    this.log(LogLevel.INFO, `Business event: ${event}`, {
      ...context,
      event,
      data,
      type: 'business_event',
    });
  }

  /**
   * Log security event
   */
  logSecurityEvent(event: string, risk: 'low' | 'medium' | 'high', context?: LogContext): void {
    const level = risk === 'high' ? LogLevel.ERROR : risk === 'medium' ? LogLevel.WARN : LogLevel.INFO;
    
    this.log(level, `Security event: ${event}`, {
      ...context,
      event,
      risk,
      type: 'security',
    });
  }
}
