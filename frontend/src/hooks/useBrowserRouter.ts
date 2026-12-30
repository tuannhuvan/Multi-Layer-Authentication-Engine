import { useCallback, useEffect, useMemo, useState } from 'react';
import { MASTER_SITEMAP_28, ScreenCode } from '../services/api';

export type RouteTarget =
  | { kind: 'LOGIN'; path: '/login' }
  | { kind: 'PROFILE'; path: '/profile' }
  | { kind: 'DASHBOARD'; path: '/dashboard' }
  | { kind: 'SCREEN'; path: string; screenCode: ScreenCode }
  | { kind: 'ROOT'; path: '/' };

const ROUTE_TO_SCREEN_MAP = new Map<string, ScreenCode>(
  MASTER_SITEMAP_28.map((scr) => [scr.route.toLowerCase(), scr.code])
);

const SCREEN_TO_ROUTE_MAP = new Map<ScreenCode, string>(
  MASTER_SITEMAP_28.map((scr) => [scr.code, scr.route])
);

export function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const cleaned = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned || '/';
}

export function getPathnameForScreen(code: ScreenCode): string {
  return SCREEN_TO_ROUTE_MAP.get(code) || '/teacher/gradebook';
}

export function resolveRouteTarget(pathname: string): RouteTarget {
  const norm = normalizePathname(pathname).toLowerCase();
  if (norm === '/login') {
    return { kind: 'LOGIN', path: '/login' };
  }
  if (norm === '/profile') {
    return { kind: 'PROFILE', path: '/profile' };
  }
  if (norm === '/dashboard') {
    return { kind: 'DASHBOARD', path: '/dashboard' };
  }
  const matchedCode = ROUTE_TO_SCREEN_MAP.get(norm);
  if (matchedCode) {
    return {
      kind: 'SCREEN',
      path: SCREEN_TO_ROUTE_MAP.get(matchedCode) || norm,
      screenCode: matchedCode,
    };
  }
  return { kind: 'ROOT', path: '/' };
}

/**
 * UI-04: Zero-Dependency HTML5 History Router (pushState + popstate)
 * Maps 1:1 all 28 routes in MASTER_SITEMAP_28 + /login + /profile + /dashboard.
 */
export function useBrowserRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/'
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigatePath = useCallback((nextPath: string, replace = false) => {
    const normalized = normalizePathname(nextPath);
    if (typeof window !== 'undefined') {
      const current = normalizePathname(window.location.pathname);
      if (current !== normalized) {
        if (replace) {
          window.history.replaceState({ path: normalized }, '', normalized);
        } else {
          window.history.pushState({ path: normalized }, '', normalized);
        }
      }
    }
    setPathname(normalized);
  }, []);

  const routeTarget = useMemo(() => resolveRouteTarget(pathname), [pathname]);

  return {
    pathname,
    routeTarget,
    navigatePath,
  };
}
