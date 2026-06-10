import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';
import { fail } from '../utils';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(fail(err.message));
    return;
  }

  logger.error({ err }, 'Unhandled error');
  res.status(500).json(fail('Internal server error'));
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json(fail('Route not found'));
}
