import type { NextFunction, Request, Response } from 'express';
import { verifyAdminJwtSessionAsync } from '../services/admin/auth.admin.service';
import { AppError } from '../types/api';

/**
 * Verifies a backend-issued HS256 JWT from `Authorization: Bearer <token>`,
 * enforces `role === 'admin'`, and validates revocation (local cache + Supabase PostgreSQL).
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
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

  void verifyAdminJwtSessionAsync(token).then(
    (session) => {
      req.adminUser = session.user;
      req.adminTokenJti = session.jti;
      req.adminTokenExp = session.exp;
      next();
    },
    (err) => {
      next(err);
    }
  );
}
