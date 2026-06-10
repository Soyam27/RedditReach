import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRedditConnected } from '../../middleware/auth.middleware';
import * as ctrl from './subreddit.controller';

const router = Router();

router.use(authenticate, requireRedditConnected);

/** POST /api/subreddits/analyze/:subredditName */
router.post('/analyze/:subredditName', ctrl.analyze);

/** GET /api/subreddits */
router.get('/', ctrl.list);

/** GET /api/subreddits/:subredditName */
router.get('/:subredditName', ctrl.get);

/** DELETE /api/subreddits/:subredditName */
router.delete('/:subredditName', ctrl.remove);

export default router;
