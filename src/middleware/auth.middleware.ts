import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthPayload, AuthRequest } from '../types';
import { fail } from '../utils';

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json(fail('Authentication required'));
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json(fail('Invalid or expired token'));
  }
}

export function requireRedditConnected(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user?.redditConnected) {
    res.status(403).json(fail('Reddit account required. Please connect a Reddit account first.'));
    return;
  }
  next();
}
