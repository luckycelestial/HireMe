export const DASHBOARD_ROUTES = {
  candidate: '/jobs',
  company: '/company/dashboard',
  admin: '/admin/dashboard',
};

const AUTH_OR_LANDING_PATHS = new Set([
  '/',
  '/login',
  '/admin/login',
  '/register',
  '/forgot-password',
]);

/**
 * Return the default authenticated landing route for a user role.
 */
export function getDashboardRoute(role) {
  return DASHBOARD_ROUTES[role] || '/jobs';
}

/**
 * Resolve where to send a user after authentication, preserving deep links
 * from router state or `?redirect=` while avoiding auth/landing loops.
 */
export function getSafePostAuthRedirect(location, role) {
  const fromState = location?.state?.from;
  const fromStatePath = fromState?.pathname
    ? `${fromState.pathname}${fromState.search || ''}`
    : null;
  const redirectParam = location?.search
    ? new URLSearchParams(location.search).get('redirect')
    : null;

  const candidate = fromStatePath || redirectParam;
  if (
    candidate &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    !AUTH_OR_LANDING_PATHS.has(candidate.split('?')[0]) &&
    !candidate.startsWith('/reset-password')
  ) {
    return candidate;
  }

  return getDashboardRoute(role);
}
