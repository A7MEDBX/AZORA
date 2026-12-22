/**
 * Input sanitization helpers for form submissions and PostgREST queries.
 */

// Removes NUL and ASCII control chars except \t (0x09), \n (0x0A), \r (0x0D)
const MULTILINE_CONTROL_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// Removes all ASCII control chars including \r and \n to prevent CRLF/header injection
const SINGLE_LINE_CONTROL_REGEX = /[\x00-\x1F\x7F]/g;

export function sanitizeSingleLine(value: string): string {
  return value.replace(SINGLE_LINE_CONTROL_REGEX, ' ').replace(/\s+/g, ' ').trim();
}

export function sanitizeMultiline(value: string): string {
  return value.replace(MULTILINE_CONTROL_REGEX, '').replace(/\r\n?/g, '\n').trim();
}

/**
 * Strips script/style blocks and HTML tags from plain-text public submissions
 * (e.g. guest reviews) to prevent stored XSS payloads.
 */
export function stripHtmlTags(value: string): string {
  return value
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
}

/**
 * Sanitizes a user search string for safe interpolation inside PostgREST `.or(...ilike...)`.
 * Returns `null` when no searchable characters remain so callers can short-circuit
 * instead of executing a full-table `%%` wildcard scan.
 */
export function sanitizePostgrestSearch(raw: string): string | null {
  const cleaned = raw
    .replace(SINGLE_LINE_CONTROL_REGEX, ' ')
    .replace(/[,()"'*\\]/g, ' ')
    .replace(/[%_]/g, '\\$&')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length > 0 ? `%${cleaned}%` : null;
}

/**
 * Allows only safe http(s) URLs or root-relative paths (blocks javascript:, data:, vbscript:, etc.).
 */
export function isSafeUrlOrPath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    // Disallow protocol-relative URLs like //evil.com
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
