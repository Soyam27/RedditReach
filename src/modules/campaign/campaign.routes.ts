import { Router } from 'express';
import { authenticate, requireRedditConnected } from '../../middleware/auth.middleware';
import * as ctrl from './campaign.controller';

const router = Router();

router.use(authenticate, requireRedditConnected);

/** POST /api/campaigns */
router.post('/', ctrl.create);

/** GET /api/campaigns */
router.get('/', ctrl.list);

/** GET /api/campaigns/:id */
router.get('/:id', ctrl.get);

/** GET /api/campaigns/:id/stats */
router.get('/:id/stats', ctrl.stats);

/** PUT /api/campaigns/:id */
router.put('/:id', ctrl.update);

/** PUT /api/campaigns/:id/status */
router.put('/:id/status', ctrl.changeStatus);

export default router;
