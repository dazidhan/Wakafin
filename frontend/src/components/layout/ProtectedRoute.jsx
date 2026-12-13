import { Link, Navigate, useLocation } from 'react-router-dom';
import { LockKey } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABEL } from '../../utils/formatters.js';
import { getHomeLabelForRole, getHomeRouteForRole } from '../../utils/authRedirect.js';

function describeAllowedRoles(allowedRoles) {
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    return { heading: 'Akses Terbatas', audience: 'pengguna berwenang' };
  }
  if (allowedRoles.length === 1 && allowedRoles[0] === 'SUPER_ADMIN') {
    return { heading: 'Halaman Khusus Admin Pusat', audience: 'Admin Pusat' };
  }
  if (allowedRoles.length === 1 && allowedRoles[0] === 'WAKIF') {
    return { heading: 'Halaman Khusus Wakif', audience: 'akun Wakif' };
  }
  if (allowedRoles.includes('NAZHIR')) {
    return { heading: 'Halaman Khusus Nazhir', audience: 'Nazhir' };
  }
  return {
    heading: 'Akses Terbatas',
    audience: allowedRoles.map((r) => ROLE_LABEL[r] || r).join(' atau '),
  };
}

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="h-8 w-48 animate-pulse rounded-md bg-surface-muted" />
        <div className="mt-4 h-36 w-full animate-pulse rounded-lg bg-surface-muted" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const { heading, audience } = describeAllowedRoles(allowedRoles);
    const homeRoute = getHomeRouteForRole(user.role);
    const homeLabel = getHomeLabelForRole(user.role);

    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <LockKey size={24} weight="bold" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">{heading}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Halaman ini hanya dapat diakses oleh <strong>{audience}</strong>, sedangkan akun Anda saat
          ini masuk sebagai <strong>{ROLE_LABEL[user.role] || user.role}</strong>
        </p>
        <Link
          to={homeRoute}
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          {homeLabel}
        </Link>
      </main>
    );
  }

  return children;
}
