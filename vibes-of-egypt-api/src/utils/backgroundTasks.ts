import { logger } from './logger';

const activeTasks = new Set<Promise<unknown>>();

type VercelWaitUntil = (promise: Promise<unknown>) => void;

function tryGetVercelWaitUntil(): VercelWaitUntil | null {
  try {
    const ctxSymbol = Symbol.for('@vercel/request-context');
    const registry = globalThis as unknown as Record<
      symbol,
      { get?: () => { waitUntil?: VercelWaitUntil } } | undefined
    >;
    const waitUntil = registry[ctxSymbol]?.get?.()?.waitUntil;
    return typeof waitUntil === 'function' ? waitUntil : null;
  } catch {
    return null;
  }
}

/**
 * Registers a non-blocking background task so:
 * 1. On Vercel Serverless, `waitUntil()` keeps the isolate alive until completion.
 * 2. On long-running Node servers, graceful shutdown drains in-flight tasks before exit.
 */
export function trackBackgroundTask(label: string, task: Promise<unknown>): void {
  const safeTask = task.catch((err) => {
    logger.warn('background_task_failed', {
      label,
      error: err instanceof Error ? err.message : String(err),
    });
  });

  activeTasks.add(safeTask);
  void safeTask.finally(() => {
    activeTasks.delete(safeTask);
  });

  const waitUntil = tryGetVercelWaitUntil();
  if (waitUntil) {
    try {
      waitUntil(safeTask);
    } catch {
      // Fall back to standard Promise lifecycle if outside request context
    }
  }
}

export function getActiveBackgroundTaskCount(): number {
  return activeTasks.size;
}

/**
 * Waits for all active background tasks to settle, up to `timeoutMs`.
 */
export async function drainBackgroundTasks(timeoutMs = 5_000): Promise<{
  drained: boolean;
  remaining: number;
}> {
  if (activeTasks.size === 0) {
    return { drained: true, remaining: 0 };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs);
    timer.unref?.();
  });

  const allSettled = Promise.allSettled(Array.from(activeTasks)).then(() => 'done' as const);
  const outcome = await Promise.race([allSettled, timeoutPromise]);
  if (timer) clearTimeout(timer);

  return {
    drained: outcome === 'done' && activeTasks.size === 0,
    remaining: activeTasks.size,
  };
}
