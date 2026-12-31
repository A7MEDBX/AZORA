import { env } from '../config/env';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_RE =
  /(pass(word)?|secret|token|authorization|cookie|api[-_]?key|service[-_]?role|email|replyto|phone|credit|card)/i;
const EMAIL_VALUE_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

function resolveMinLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL || env.LOG_LEVEL || '').toLowerCase();
  if (raw === 'debug' || raw === 'info' || raw === 'warn' || raw === 'error') {
    return raw;
  }
  return env.NODE_ENV === 'production' ? 'info' : 'debug';
}

export function redactPiiString(value: string): string {
  return value.replace(EMAIL_VALUE_RE, '[redacted-email]');
}

export function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactPiiString(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactPiiString(value.message),
      ...(env.NODE_ENV !== 'production' && value.stack ? { stack: value.stack } : {}),
    };
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[redacted]';
      } else {
        out[k] = sanitizeLogValue(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export function emitStructuredLog(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>
): void {
  if (
    (env.NODE_ENV === 'test' || process.env.NODE_ENV === 'test') &&
    process.env.ENABLE_TEST_LOGS !== 'true'
  ) {
    return;
  }
  if (LEVEL_RANK[level] < LEVEL_RANK[resolveMinLevel()]) {
    return;
  }

  const record: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    service: 'vibes-of-egypt-api',
    env: env.NODE_ENV,
    event,
    ...(meta ? (sanitizeLogValue(meta) as Record<string, unknown>) : {}),
  };

  const line = JSON.stringify(record);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (event: string, meta?: Record<string, unknown>) => emitStructuredLog('debug', event, meta),
  info: (event: string, meta?: Record<string, unknown>) => emitStructuredLog('info', event, meta),
  warn: (event: string, meta?: Record<string, unknown>) => emitStructuredLog('warn', event, meta),
  error: (event: string, meta?: Record<string, unknown>) => emitStructuredLog('error', event, meta),
};
