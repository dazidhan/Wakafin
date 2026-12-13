import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Buildings,
  CaretDown,
  Crown,
  GearSix,
  List,
  ShieldCheck,
  SignOut,
  SquaresFour,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABEL } from '../../utils/formatters.js';

const ProfileSettingsModal = lazy(() =>
  import('../profile/ProfileSettingsModal.jsx').then((m) => ({ default: m.ProfileSettingsModal }))
);

function getPrimaryPanelMeta(role) {
  if (role === 'SUPER_ADMIN') {
    return { to: '/admin', label: 'Panel Admin', icon: Crown };
  }
  if (role === 'NAZHIR') {
    return { to: '/nazhir', label: 'Panel Nazhir', icon: ShieldCheck };
  }
  return { to: '/dashboard', label: 'Wakaf Saya', icon: SquaresFour };
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  useEffect(() => {
    setDropdownOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const handlePointerDown = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-brand' : 'text-ink-secondary hover:text-ink'
    }`;

  const roleText = ROLE_LABEL[user?.role] || user?.role;
  const primaryPanel = getPrimaryPanelMeta(user?.role);
  const PrimaryPanelIcon = primaryPanel.icon;

  return (
    <>
      <header className="no-print sticky top-0 z-40 h-[72px] border-b border-border/60 bg-surface/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
              <ShieldCheck size={20} weight="bold" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight">Wakafin</span>
          </Link>

          {/* 4 Menu Publik Utama — Selalu Lega & Simetris untuk Semua Role */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navigasi Utama">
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
          </nav>

          {/* Aksi Kanan: 1 Shortcut Panel Utama + Dropdown Profil Aksesibel */}
          <div className="hidden lg:flex shrink-0 items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <NavLink
                  to={primaryPanel.to}
                  className={({ isActive }) =>
                    `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-brand text-white shadow-xs'
                        : 'border border-brand-border bg-brand-soft/70 text-brand hover:bg-brand hover:text-white'
                    }`
                  }
                >
                  <PrimaryPanelIcon size={16} weight="bold" aria-hidden="true" />
                  <span>{primaryPanel.label}</span>
                </NavLink>

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={dropdownOpen}
                    aria-label="Menu Akun Pengguna"
                    className="flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-surface-subtle pl-3 pr-3 py-1.5 ring-1 ring-border/70 hover:ring-brand-border hover:bg-brand-soft/40 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <UserCircle size={18} className="shrink-0 text-brand" aria-hidden="true" />
                    <span className="max-w-[128px] truncate text-sm font-medium text-ink">
                      {user?.name}
                    </span>
                    <span className="text-xs text-ink-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-brand whitespace-nowrap">
                      {roleText}
                    </span>
                    <CaretDown
                      size={14}
                      weight="bold"
                      aria-hidden="true"
                      className={`shrink-0 text-ink-muted transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div
                      role="menu"
                      aria-label="Navigasi Akun"
                      className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-border bg-surface p-2 shadow-xl ring-1 ring-ink/5"
                    >
                      <div className="border-b border-border px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                        <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                      </div>

                      <div className="py-1.5 space-y-0.5">
                        {user?.role === 'SUPER_ADMIN' && (
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setDropdownOpen(false)}
                            className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
                          >
                            <Crown size={16} className="text-brand shrink-0" aria-hidden="true" />
                            <span>Panel Admin</span>
                          </Link>
                        )}

                        {(user?.role === 'NAZHIR' || user?.role === 'SUPER_ADMIN') && (
                          <Link
                            to="/nazhir"
                            role="menuitem"
                            onClick={() => setDropdownOpen(false)}
                            className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
                          >
                            <ShieldCheck
                              size={16}
                              className="text-brand shrink-0"
                              aria-hidden="true"
                            />
                            <span>Panel Nazhir</span>
                          </Link>
                        )}

                        <Link
                          to="/dashboard"
                          role="menuitem"
                          onClick={() => setDropdownOpen(false)}
                          className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
                        >
                          <SquaresFour
                            size={16}
                            className="text-brand shrink-0"
                            aria-hidden="true"
                          />
                          <span>Wakaf Saya</span>
                        </Link>

                        {user?.role === 'WAKIF' && (
                          <Link
                            to="/ajukan-nazhir"
                            role="menuitem"
                            onClick={() => setDropdownOpen(false)}
                            className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
                          >
                            <Buildings
                              size={16}
                              className="text-brand shrink-0"
                              aria-hidden="true"
                            />
                            <span>Daftar Jadi Nazhir</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDropdownOpen(false);
                            setProfileOpen(true);
                          }}
                          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
                        >
                          <GearSix size={16} className="text-ink-muted shrink-0" aria-hidden="true" />
                          <span>Pengaturan Akun</span>
                        </button>
                      </div>

                      <div className="border-t border-border pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-danger hover:bg-danger-bg transition-colors cursor-pointer"
                        >
                          <SignOut size={16} className="shrink-0" aria-hidden="true" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors whitespace-nowrap"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap shadow-xs"
                >
                  Daftar Akun
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={menuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink lg:hidden hover:bg-surface-subtle cursor-pointer"
          >
            {menuOpen ? <X size={22} /> : <List size={22} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-b border-border bg-surface px-4 pb-5 pt-3 lg:hidden">
            <nav className="flex flex-col gap-1.5" aria-label="Navigasi Mobile">
              <NavLink
                to="/"
                end
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Program Wakaf
              </NavLink>
              <NavLink
                to="/peta-program"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Peta Program
              </NavLink>
              <NavLink
                to="/tentang-kami"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Tentang Kami
              </NavLink>
              <NavLink
                to="/verify"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                Verifikasi Sertifikat
              </NavLink>

              {isAuthenticated && (
                <div className="mt-1 border-t border-border pt-2 flex flex-col gap-1">
                  {user?.role === 'SUPER_ADMIN' && (
                    <NavLink
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
                    >
                      Panel Admin
                    </NavLink>
                  )}
                  {(user?.role === 'NAZHIR' || user?.role === 'SUPER_ADMIN') && (
                    <NavLink
                      to="/nazhir"
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
                    >
                      Panel Nazhir
                    </NavLink>
                  )}
                  <NavLink
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface-subtle"
                  >
                    Wakaf Saya
                  </NavLink>
                  {user?.role === 'WAKIF' && (
                    <NavLink
                      to="/ajukan-nazhir"
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-brand hover:bg-brand-soft/50"
                    >
                      Daftar Jadi Nazhir
                    </NavLink>
                  )}
                </div>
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
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft/60 text-sm font-semibold text-brand cursor-pointer"
                    >
                      <GearSix size={16} aria-hidden="true" />
                      Pengaturan Akun
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-danger-border text-sm font-semibold text-danger hover:bg-danger-bg cursor-pointer"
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
                      className="flex min-h-11 w-full items-center justify-center rounded-xl border border-border text-sm font-medium text-ink"
                    >
                      Masuk
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-11 w-full items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white"
                    >
                      Daftar Akun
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
