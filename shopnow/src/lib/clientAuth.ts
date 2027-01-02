"use client";

const AUTH_CACHE_TTL_MS = 60_000;

let cachedAuth: { value: boolean; fetchedAt: number } | null = null;
let inFlightAuth: Promise<boolean> | null = null;

/**
 * Returns the cached client authentication boolean synchronously when fresh,
 * or `null` when not yet checked or expired.
 */
export function getCachedClientAuth(): boolean | null {
  if (!cachedAuth) return null;
  if (Date.now() - cachedAuth.fetchedAt >= AUTH_CACHE_TTL_MS) return null;
  return cachedAuth.value;
}

/**
 * Fetches and caches `/api/auth/me` across all client components (Navbar,
 * CustomerActivityTracker, etc.) with in-flight promise deduplication so
 * navigating never triggers redundant auth probes or wasted anonymous tracking calls.
 */
export function getClientAuthStatus(forceRefresh = false): Promise<boolean> {
  if (!forceRefresh) {
    const fresh = getCachedClientAuth();
    if (fresh !== null) {
      return Promise.resolve(fresh);
    }
    if (inFlightAuth) {
      return inFlightAuth;
    }
  }

  const request = fetch("/api/auth/me", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : { authenticated: false }))
    .then((data) => {
      const authenticated = Boolean(data?.authenticated);
      cachedAuth = { value: authenticated, fetchedAt: Date.now() };
      return authenticated;
    })
    .catch(() => {
      return cachedAuth?.value ?? false;
    })
    .finally(() => {
      if (inFlightAuth === request) {
        inFlightAuth = null;
      }
    });

  inFlightAuth = request;
  return request;
}
