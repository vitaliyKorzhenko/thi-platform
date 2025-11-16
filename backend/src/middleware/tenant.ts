import { Request, Response, NextFunction } from 'express';

/**
 * Tenant Context Provider
 * 
 * This middleware extracts the tenant (project_id) from the JWT token
 * and makes it available throughout the request lifecycle.
 * 
 * This is critical for implementing the Global Query Filter pattern
 * as described in the specification (Section 1.2).
 */

export interface TenantContext {
  projectId: number;
  membershipId: number;
  userId: string;
  role: string;
}

// Store tenant context in async local storage for access in repositories
import { AsyncLocalStorage } from 'async_hooks';
export const tenantContext = new AsyncLocalStorage<TenantContext>();

export const extractTenantContext = (req: Request, res: Response, next: NextFunction) => {
  if (!req.auth) {
    return next();
  }

  const context: TenantContext = {
    projectId: req.auth.projectId,
    membershipId: req.auth.membershipId,
    userId: req.auth.userId,
    role: req.auth.role
  };

  // Run the rest of the request in this tenant context
  tenantContext.run(context, () => {
    next();
  });
};

export const getCurrentTenantContext = (): TenantContext | undefined => {
  return tenantContext.getStore();
};

export const requireTenantContext = (): TenantContext => {
  const context = getCurrentTenantContext();
  if (!context) {
    throw new Error('Tenant context not available');
  }
  return context;
};

