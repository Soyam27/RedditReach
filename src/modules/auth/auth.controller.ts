import { Request, Response, NextFunction } from 'express';
import * as AuthService from './auth.service';
import { AuthRequest } from '../../types';
import { ok } from '../../utils';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await AuthService.register(req.body);
    res.status(201).json(ok(result, 'Registration successful'));
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await AuthService.login(req.body);
    res.status(200).json(ok(result, 'Login successful'));
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tokens = await AuthService.refresh(req.body.refreshToken);
    res.status(200).json(ok(tokens, 'Tokens refreshed'));
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await AuthService.logout(req.body.refreshToken ?? '');
    res.status(200).json(ok(null, 'Logged out successfully'));
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await AuthService.changePassword(
      req.user!.userId,
      req.body.currentPassword,
      req.body.newPassword,
    );
    res.status(200).json(ok(null, 'Password changed successfully'));
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    res.status(200).json(ok(req.user));
  } catch (err) {
    next(err);
  }
}
