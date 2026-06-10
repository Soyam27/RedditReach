import { Router } from 'express';
import { authenticate, requireRedditConnected } from '../../middleware/auth.middleware';
import * as ctrl from './content.controller';

const router = Router();

router.use(authenticate, requireRedditConnected);

/** POST /api/content/generate */
router.post('/generate', ctrl.generate);

/** GET /api/content */
router.get('/', ctrl.list);

/** GET /api/content/:id */
router.get('/:id', ctrl.get);

/** PUT /api/content/:id/approve */
router.put('/:id/approve', ctrl.approve);

/** PUT /api/content/:id/reject */
router.put('/:id/reject', ctrl.reject);

/** DELETE /api/content/:id */
router.delete('/:id', ctrl.remove);

export default router;
