import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  EnvelopeSimple,
  Phone,
  Clock,
  MapPin,
  Scales,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';

export function Footer() {
  const { user, isAuthenticated } = useAuth();

  const accountLink = !isAuthenticated
    ? { to: '/register', label: 'Daftar Akun Wakif' }
    : user?.role === 'SUPER_ADMIN'
      ? { to: '/admin', label: 'Panel Super Admin' }
      : user?.role === 'NAZHIR'
        ? { to: '/nazhir', label: 'Panel Pengelola Nazhir' }
        : { to: '/dashboard', label: 'Dashboard Wakif' };

  return (
    <footer className="no-print border-t border-border/60 bg-surface-subtle">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Kolom 1: Brand & Kepatuhan */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
                <ShieldCheck size={20} weight="bold" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight">Wakafin</span>
            </Link>
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Platform penyaluran dan pelaporan siklus hidup Wakaf Melalui Uang untuk pengadaan
              aset fisik kekal yang dikelola secara amanah, terukur, dan terbuka
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-border/70">
              <Scales size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>Selaras Prinsip Wakaf · UU No. 41 Tahun 2004</span>
            </div>
          </div>

          {/* Kolom 2: Program & Layanan */}
          <div className="lg:col-span-2">
            <h2 className="text-sm font-bold text-ink">Program &amp; Layanan</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <a href="/#program" className="hover:text-brand transition-colors">
                  Program Wakaf
                </a>
              </li>
              <li>
                <Link to="/peta-program" className="hover:text-brand transition-colors">
                  Peta Program Nusantara
                </Link>
              </li>
              <li>
                <Link to="/tentang-kami" className="hover:text-brand transition-colors">
                  Tentang Kami
                </Link>
              </li>
              <li>
                <Link to={accountLink.to} className="hover:text-brand transition-colors">
                  {accountLink.label}
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Transparansi & Tata Kelola */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold text-ink">Transparansi &amp; Tata Kelola</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link to="/verify" className="hover:text-brand transition-colors">
                  Verifikasi Sertifikat Ikrar
                </Link>
              </li>
              <li>
                <a href="/#mengapa-wakafin" className="hover:text-brand transition-colors">
                  Mengapa Berwakaf di Wakafin
                </a>
              </li>
              <li>
                <a href="/#cerita-wakif" className="hover:text-brand transition-colors">
                  Cerita &amp; Doa Para Wakif
                </a>
              </li>
              <li>
                <Link to="/tentang-kami" className="hover:text-brand transition-colors">
                  Tata Kelola Dana Amanah
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Layanan & Kontak Resmi */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold text-ink">Layanan &amp; Kontak Nazhir</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
              <li className="flex items-start gap-2.5">
                <EnvelopeSimple size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <a href="mailto:layanan@wakafin.id" className="hover:text-brand transition-colors">
                  layanan@wakafin.id
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <span>+62 21 5088 2026</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <span>Senin – Jumat, 08.00 – 17.00 WIB</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <span>Jakarta Selatan, DKI Jakarta</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Wakafin — Seluruh hak cipta dilindungi</p>
          <p>
            Pembayaran terverifikasi:{' '}
            <span className="font-medium text-ink-secondary">
              QRIS · Virtual Account · e-Wallet
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
