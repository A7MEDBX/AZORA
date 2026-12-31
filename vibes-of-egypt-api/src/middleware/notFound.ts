import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../types/api';

export function notFound(req: Request, _res: Response, next: NextFunction): void {
  const isProd = env.NODE_ENV === 'production' || process.env.NODE_ENV === 'production';
  const message = isProd
    ? 'Route not found'
    : `Route not found: ${req.method} ${req.originalUrl}`;
  next(new AppError(message, 404, 'NOT_FOUND'));
}
