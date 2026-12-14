import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchPrivateCertificateByCode } from '../services/transparencyApi.js';
import { extractErrorMessage } from '../services/api.js';
import { CertificateCard } from '../components/certificate/CertificateCard.jsx';
import { getHomeLabelForRole, getHomeRouteForRole } from '../utils/authRedirect.js';

export function CertificatePage() {
  const { code } = useParams();
  const { user } = useAuth();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPrivateCertificateByCode(code);
        if (!cancelled) setCert(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            extractErrorMessage(
              err,
              'Sertifikat tidak dapat dimuat. Pastikan nomor sertifikat benar atau coba beberapa saat lagi'
            )
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 print:m-0 print:max-w-none print:p-0">
      <Link
        to={getHomeRouteForRole(user?.role)}
        className="no-print inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {getHomeLabelForRole(user?.role)}
      </Link>

      <div className="mt-5 print:mt-0">
        {loading ? (
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        ) : error ? (
          <div className="rounded-2xl border border-danger-border bg-danger-bg p-8 text-center">
            <WarningCircle size={32} weight="fill" className="mx-auto text-danger" />
            <h1 className="mt-3 text-lg font-bold text-ink">Sertifikat Tidak Ditemukan</h1>
            <p className="mt-1 text-sm text-danger">{error}</p>
          </div>
        ) : (
          <CertificateCard certificate={cert} showPrintButton />
        )}
      </div>
    </main>
  );
}
