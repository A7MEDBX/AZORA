import { useEffect, useRef, useState } from 'react';

/**
 * Renders catalog cards progressively as the visitor scrolls so initial page
 * load only fetches the first batch of images instead of bursting 20+ CDN
 * requests concurrently. Falls back to rendering all items if IntersectionObserver
 * is unavailable (e.g. non-browser test environments).
 */
export function useProgressiveList<T>(
  items: T[],
  initialCount = 9,
  batchSize = 9
) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [items.length, initialCount]);

  const hasMore = items.length > visibleCount;

  useEffect(() => {
    if (!hasMore || typeof IntersectionObserver === 'undefined') {
      if (hasMore && typeof IntersectionObserver === 'undefined') {
        setVisibleCount(items.length);
      }
      return;
    }

    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(items.length, prev + batchSize));
        }
      },
      { rootMargin: '300px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, items.length, batchSize]);

  return {
    visibleItems: items.slice(0, visibleCount),
    hasMore,
    sentinelRef,
  };
}
