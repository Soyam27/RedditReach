import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import * as ctrl from './auth.controller';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
} from './auth.validation';

const router = Router();

/**
 * POST /api/auth/register
 * Body: { email, password, workspaceName }
 */
router.post('/register', validate(registerSchema), ctrl.register);

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
router.post('/login', validate(loginSchema), ctrl.login);

/**
 * POST /api/auth/refresh
 * Body: { refreshToken }
 */
router.post('/refresh', validate(refreshTokenSchema), ctrl.refresh);

/**
 * POST /api/auth/logout
 * Body: { refreshToken }
 */
router.post('/logout', ctrl.logout);

/**
 * GET /api/auth/me   [protected]
 */
router.get('/me', authenticate, ctrl.me);

/**
 * PUT /api/auth/change-password   [protected]
 */
router.put(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  ctrl.changePassword as any,
);

export default router;
