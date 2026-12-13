/**
 * Returns the primary landing route for an authenticated user role.
 */
export function getHomeRouteForRole(role) {
  if (role === 'SUPER_ADMIN') return '/admin';
  if (role === 'NAZHIR') return '/nazhir';
  return '/dashboard';
}

/**
 * Returns a contextual "back to home panel" label for a role.
 */
export function getHomeLabelForRole(role) {
  if (role === 'SUPER_ADMIN') return 'Kembali ke Panel Admin';
  if (role === 'NAZHIR') return 'Kembali ke Panel Nazhir';
  return 'Kembali ke Wakaf Saya';
}

/**
 * Validates and authorizes a post-login redirect target (`location.state.from`).
 * Blocks open redirects (`//evil.com`, `https://...`), auth loop routes,
 * and cross-role mismatches (e.g. WAKIF redirected to `/admin`).
 */
export function resolveSafePostLoginRedirect(from, role) {
  const fallback = getHomeRouteForRole(role);
  if (typeof from !== 'string') return fallback;

  const trimmed = from.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\r\n]/.test(trimmed)
  ) {
    return fallback;
  }

  const pathname = trimmed.split(/[?#]/)[0];
  if (pathname === '/login' || pathname === '/register') {
    return fallback;
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return role === 'SUPER_ADMIN' ? trimmed : fallback;
  }

  if (pathname === '/nazhir' || pathname.startsWith('/nazhir/')) {
    return role === 'NAZHIR' || role === 'SUPER_ADMIN' ? trimmed : fallback;
  }

  if (pathname === '/ajukan-nazhir' || pathname.startsWith('/ajukan-nazhir/')) {
    return role === 'WAKIF' ? trimmed : fallback;
  }

  return trimmed;
}
