import { lazy, Suspense, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { List, X, ShieldCheck, SignOut, UserCircle, GearSix } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABEL } from '../../utils/formatters.js';

const ProfileSettingsModal = lazy(() =>
  import('../profile/ProfileSettingsModal.jsx').then((m) => ({ default: m.ProfileSettingsModal }))
);

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-brand' : 'text-ink-secondary hover:text-ink'
    }`;

  const roleText = ROLE_LABEL[user?.role] || user?.role;

  return (
    <>
    <header className="no-print sticky top-0 z-40 h-[72px] border-b border-border/60 bg-surface/92 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
            <ShieldCheck size={20} weight="bold" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">Wakafin</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi Utama">
          <NavLink to="/" end className={navLinkClass}>
            Program Wakaf
          </NavLink>
          <NavLink to="/peta-program" className={navLinkClass}>
            Peta Program
          </NavLink>
          <NavLink to="/tentang-kami" className={navLinkClass}>
            Tentang Kami
          </NavLink>
          <NavLink to="/verify" className={navLinkClass}>
            Verifikasi Sertifikat
          </NavLink>
          {isAuthenticated && user?.role === 'SUPER_ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              Panel Admin
            </NavLink>
          )}
          {isAuthenticated && (user?.role === 'NAZHIR' || user?.role === 'SUPER_ADMIN') && (
            <NavLink to="/nazhir" className={navLinkClass}>
              Panel Nazhir
            </NavLink>
          )}
          {isAuthenticated && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                title="Pengaturan Akun"
                aria-label="Buka Pengaturan Akun"
                className="flex min-h-10 items-center gap-2 rounded-full bg-surface-subtle pl-3 pr-3.5 py-1.5 ring-1 ring-border/70 hover:ring-brand-border hover:bg-brand-soft/40 transition-all cursor-pointer"
              >
                <UserCircle size={18} className="text-brand" aria-hidden="true" />
                <span className="text-sm font-medium text-ink max-w-[140px] truncate">
                  {user?.name}
                </span>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                  {roleText}
                </span>
                <GearSix size={15} className="text-ink-muted" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/80 px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors cursor-pointer"
              >
                <SignOut size={16} aria-hidden="true" />
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap shadow-xs"
              >
                Daftar Wakif
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={menuOpen}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink md:hidden hover:bg-surface-subtle"
        >
          {menuOpen ? <X size={22} /> : <List size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-b border-border bg-surface px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Navigasi Mobile">
            <NavLink
              to="/"
              end
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Program Wakaf
            </NavLink>
            <NavLink
              to="/peta-program"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Peta Program
            </NavLink>
            <NavLink
              to="/tentang-kami"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Tentang Kami
            </NavLink>
            <NavLink
              to="/verify"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Verifikasi Sertifikat
            </NavLink>
            {isAuthenticated && user?.role === 'SUPER_ADMIN' && (
              <NavLink
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Panel Admin
              </NavLink>
            )}
            {isAuthenticated && (user?.role === 'NAZHIR' || user?.role === 'SUPER_ADMIN') && (
              <NavLink
                to="/nazhir"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Panel Nazhir
              </NavLink>
            )}
            {isAuthenticated && (
              <NavLink
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Dashboard
              </NavLink>
            )}
            <div className="mt-2 border-t border-border pt-3 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setProfileOpen(true);
                    }}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-brand-border bg-brand-soft/60 text-sm font-semibold text-brand cursor-pointer"
                  >
                    <GearSix size={16} aria-hidden="true" />
                    Pengaturan Akun
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-ink cursor-pointer"
                  >
                    <SignOut size={16} />
                    Keluar ({user?.name})
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 w-full items-center justify-center rounded-md border border-border text-sm font-medium text-ink"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 w-full items-center justify-center rounded-md bg-brand text-sm font-semibold text-white"
                  >
                    Daftar Wakif
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
    {profileOpen && (
      <Suspense fallback={null}>
        <ProfileSettingsModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      </Suspense>
    )}
    </>
  );
}
