import type { Location } from 'react-router';
import { resolveHomeRoute } from '@/layouts/config/navItems';
import type { AuthUser } from '@/types/auth';

/** Resolves the post-login destination, preserving a deep link when present. */
export function resolvePostLoginPath(location: Pick<Location, 'pathname' | 'search'>, user: AuthUser): string {
  const requestedPath = `${location.pathname}${location.search}`;
  if (requestedPath && requestedPath !== '/' && location.pathname !== '/login') {
    return requestedPath;
  }
  return resolveHomeRoute(user);
}
