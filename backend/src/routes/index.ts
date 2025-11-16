import { Router } from 'express';
import specialistRoutes from './specialist.routes';
import managementRoutes from './management.routes';
import adminRoutes from './admin.routes';
import webhookRoutes from './webhook.routes';
import publicRoutes from './public.routes';
import { extractTenantContext } from '../middleware/tenant';

const router = Router();

// Public routes (no auth required)
router.use('/', publicRoutes);

// Webhook routes (HMAC auth)
router.use('/api/v1', webhookRoutes);

// Protected routes (JWT auth + tenant context)
router.use('/api/v1/specialist', extractTenantContext, specialistRoutes);
router.use('/api/v1/management', extractTenantContext, managementRoutes);
router.use('/api/v1/admin', extractTenantContext, adminRoutes);

export default router;

