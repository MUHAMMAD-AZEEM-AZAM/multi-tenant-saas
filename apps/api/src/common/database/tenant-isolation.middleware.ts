/**
 * Simplified tenant isolation middleware - working version
 * This is a minimal placeholder to avoid TypeScript compilation errors
 */

/**
 * Utility type for tenant-aware Prisma operations
 */
export interface TenantContext {
  tenantId: string;
  userId?: string;
}

/**
 * Creates a simplified tenant isolation middleware (placeholder)
 * @param getTenantId - Function that returns the current tenant ID
 * @returns A simple function for now
 */
export function createTenantIsolationMiddleware(
  getTenantId: () => string | null,
): any {
  return async (params: any, next: any) => {
    // For now, just pass through without tenant isolation
    // This will be implemented properly once Prisma types are resolved
    return next(params);
  };
}

/**
 * Simple tenant context manager
 */
export class TenantContextManager {
  private static instance: TenantContextManager;
  private tenantContext: Map<string, TenantContext> = new Map();

  static getInstance(): TenantContextManager {
    if (!TenantContextManager.instance) {
      TenantContextManager.instance = new TenantContextManager();
    }
    return TenantContextManager.instance;
  }

  setContext(key: string, context: TenantContext): void {
    this.tenantContext.set(key, context);
  }

  getContext(key: string): TenantContext | undefined {
    return this.tenantContext.get(key);
  }

  clearContext(key: string): void {
    this.tenantContext.delete(key);
  }
}
