import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import * as ctrl from './reddit-account.controller';

const router = Router();

/**
 * GET /api/reddit/oauth/authorize   [protected]
 * Returns the Reddit OAuth URL to redirect the user to.
 */
router.get('/oauth/authorize', authenticate, ctrl.authorize);

/**
 * GET /api/reddit/oauth/callback
 * Reddit redirects here after the user grants access.
 * Not a protected route — identity comes from the signed state param.
 */
router.get('/oauth/callback', ctrl.callback);

/**
 * GET /api/reddit/accounts   [protected]
 * List all connected Reddit accounts for the workspace.
 */
router.get('/accounts', authenticate, ctrl.listAccounts);

/**
 * DELETE /api/reddit/accounts/:accountId   [protected]
 */
router.delete('/accounts/:accountId', authenticate, ctrl.disconnectAccount);

export default router;
