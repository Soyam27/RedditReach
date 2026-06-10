import { Router } from 'express';
import { authenticate, requireRedditConnected } from '../../middleware/auth.middleware';
import * as ctrl from './warmup.controller';

const router = Router();

router.use(authenticate, requireRedditConnected);

/** GET /api/warmup/accounts/:accountId/status */
router.get('/accounts/:accountId/status', ctrl.getStatus);

/** GET /api/warmup/accounts/:accountId/tasks */
router.get('/accounts/:accountId/tasks', ctrl.getTasks);

/** POST /api/warmup/accounts/:accountId/advance-phase */
router.post('/accounts/:accountId/advance-phase', ctrl.advancePhase);

/** PUT /api/warmup/tasks/:taskId/complete */
router.put('/tasks/:taskId/complete', ctrl.completeTask);

/** PUT /api/warmup/tasks/:taskId/fail */
router.put('/tasks/:taskId/fail', ctrl.failTask);

/** PUT /api/warmup/tasks/:taskId/skip */
router.put('/tasks/:taskId/skip', ctrl.skipTask);

export default router;
