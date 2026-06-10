import { Router } from 'express';
import { authenticate, requireRedditConnected } from '../../middleware/auth.middleware';
import * as ctrl from './safety.controller';

const router = Router();

router.use(authenticate, requireRedditConnected);

/** GET /api/safety/accounts/:accountId/profile */
router.get('/accounts/:accountId/profile', ctrl.getProfile);

/** PUT /api/safety/accounts/:accountId/profile */
router.put('/accounts/:accountId/profile', ctrl.updateProfile);

/** GET /api/safety/accounts/:accountId/health */
router.get('/accounts/:accountId/health', ctrl.getHealthHistory);

export default router;
