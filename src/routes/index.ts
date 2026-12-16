import { Router } from 'express';
import authRoutes from './auth.routes';
import workflowRoutes from './workflow.routes';
import notificationRoutes from './notification.routes';
import templateRoutes from './template.routes';
import subscriberRoutes from './subscriber.routes';
import webhookRoutes from './webhook.routes';

const router = Router();

// Public routes
router.use('/auth', authRoutes);

// Protected routes (require authentication)
// We'll add authentication middleware later
router.use('/workflows', workflowRoutes);
router.use('/notifications', notificationRoutes);
router.use('/templates', templateRoutes);
router.use('/subscribers', subscriberRoutes);
router.use('/webhooks', webhookRoutes);

export default router;