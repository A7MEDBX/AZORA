import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError, type ApiErrorResponse } from '../types/api';
import { mapDbError, type PostgrestLikeError } from '../utils/dbError';

const PG_ERROR_CODES = new Set(['23505', '23503', '22P02', '23514']);

function isPostgresConstraintError(err: unknown): err is PostgrestLikeError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string' &&
    PG_ERROR_CODES.has((err as { code: string }).code)
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction
): void {
  const isProd = env.NODE_ENV === 'production' || process.env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    const isServerError = err.statusCode >= 500;
    if (isServerError && env.NODE_ENV !== 'test') {
      console.error(`[AppError ${err.statusCode} ${err.code}]`, err.message);
    }

    const safeMessage =
      isServerError && isProd
        ? 'An internal server error occurred'
        : err.message;

    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: safeMessage,
        ...(err.details !== undefined && !isProd ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.flatten(),
      },
    });
    return;
  }

  if (isPostgresConstraintError(err)) {
    const mapped = mapDbError(err, 'Database operation failed');
    const safeDbMessage =
      isProd && mapped.code === 'CONSTRAINT_VIOLATION'
        ? 'Request violates a data constraint.'
        : mapped.message;

    res.status(mapped.statusCode).json({
      error: {
        code: mapped.code,
        message: safeDbMessage,
        ...(mapped.details !== undefined && !isProd ? { details: mapped.details } : {}),
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON payload',
      },
    });
    return;
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isProd
        ? 'An unexpected error occurred'
        : err instanceof Error
          ? err.message
          : 'An unexpected error occurred',
    },
  });
}
