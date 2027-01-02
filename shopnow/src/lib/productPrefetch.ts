"use client";

const prefetchedRoutes = new Set<string>();
const MAX_PREFETCHED_ROUTES = 120;

/**
 * Triggers a one-time Next.js route prefetch on user intent (hover / touchstart)
 * while preventing scroll-time RSC prefetch storms across large product grids.
 */
export function prefetchRouteOnce(
  router: { prefetch: (href: string) => void },
  href: string
): void {
  if (!href || prefetchedRoutes.has(href)) return;
  if (prefetchedRoutes.size >= MAX_PREFETCHED_ROUTES) {
    prefetchedRoutes.clear();
  }
  prefetchedRoutes.add(href);
  router.prefetch(href);
}
