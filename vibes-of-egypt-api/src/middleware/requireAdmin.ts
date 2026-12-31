import type { NextFunction, Request, Response } from 'express';
import { verifyAdminJwtSession } from '../services/admin/auth.admin.service';
import { AppError } from '../types/api';

/**
 * Verifies a backend-issued HS256 JWT from `Authorization: Bearer <token>`
 * and enforces `role === 'admin'`.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new AppError('Missing or malformed Authorization Bearer token', 401, 'UNAUTHORIZED'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new AppError('Empty Authorization Bearer token', 401, 'UNAUTHORIZED'));
      return;
    }

    const session = verifyAdminJwtSession(token);
    req.adminUser = session.user;
    req.adminTokenJti = session.jti;
    req.adminTokenExp = session.exp;
    next();
  } catch (err) {
    next(err);
  }
}
