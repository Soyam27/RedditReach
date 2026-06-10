import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import * as ctrl from './user.controller';

const router = Router();

/**
 * GET /api/user/profile   [protected]
 */
router.get('/profile', authenticate, ctrl.getProfile);

/**
 * PUT /api/user/timezone   [protected]
 * Body: { timezone: string }
 */
router.put('/timezone', authenticate, ctrl.updateTimezone);

export default router;
