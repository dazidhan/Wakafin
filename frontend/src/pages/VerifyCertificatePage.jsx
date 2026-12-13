import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, XCircle, ArrowRight, SealCheck } from '@phosphor-icons/react';
import { verifyCertificateByCode } from '../services/transparencyApi.js';
import { formatDateID, formatRupiah } from '../utils/formatters.js';
import { formatWakafPortion } from '../utils/calculator.js';

export function VerifyCertificatePage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verify() {
      setLoading(true);
      try {
        const res = await verifyCertificateByCode(code);
        if (!cancelled) {
          setData(res);
          setIsValid(Boolean(res?.valid));
        }
      } catch {
        if (!cancelled) {
          setData(null);
          setIsValid(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    verify();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      {loading ? (
        <div className="space-y-4 rounded-2xl bg-surface p-8 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-32 w-full animate-pulse rounded-xl bg-surface-muted" />
        </div>
      ) : isValid && data ? (
        <section className="rounded-2xl bg-surface p-6 sm:p-8 ring-1 ring-status-success-border shadow-[var(--shadow-soft)]">
          <div className="flex items-start gap-3">
            <CheckCircle
              size={28}
              weight="fill"
              className="shrink-0 text-status-success-text"
              aria-hidden="true"
            />
            <div>
              <span className="inline-flex rounded-full bg-status-success-bg px-3 py-0.5 text-xs font-semibold text-status-success-text">
                Sertifikat Terverifikasi
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                Sertifikat Ikrar Wakaf Asli &amp; Tercatat
              </h1>
            </div>
          </div>

          <dl className="mt-6 divide-y divide-border/70 rounded-xl bg-surface-subtle px-5 text-sm">
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Nomor Sertifikat</dt>
              <dd className="font-mono font-semibold text-ink">{data.certificate_code}</dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Nama Wakif</dt>
              <dd className="font-semibold text-ink">{data.wakif_name}</dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Program Wakaf</dt>
              <dd className="font-semibold text-ink sm:text-right">{data.campaign?.title || '-'}</dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Nazhir Pengelola</dt>
              <dd className="inline-flex items-center gap-1.5 font-semibold text-ink sm:justify-end">
                <SealCheck
                  size={16}
                  weight="fill"
                  className="shrink-0 text-status-success-text"
                  aria-hidden="true"
                />
                <span>
                  {data.campaign?.nazhir_name ||
                    data.campaign?.nazhir?.organization_name ||
                    'Nazhir Amanah Nusantara'}
                </span>
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Nominal &amp; Paket Wakaf</dt>
              <dd className="font-display font-bold text-brand tabular-nums sm:text-right">
                {formatRupiah(data.amount)}{' '}
                <span className="font-sans text-xs font-medium text-ink-secondary">
                  (
                  {formatWakafPortion({
                    amount: data.amount,
                    packageQty: data.package_qty,
                    unitPrice: data.campaign?.unit_price,
                    unitName: data.package_label || data.campaign?.unit_name || '',
                    compact: !data.package_label,
                  })}
                  )
                </span>
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row">
              <dt className="text-ink-muted">Tanggal Ikrar</dt>
              <dd className="font-medium text-ink">{formatDateID(data.issued_at)}</dd>
            </div>
          </dl>

          {data.campaign?.slug && (
            <Link
              to={`/campaigns/${data.campaign.slug}`}
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-xs"
            >
              Pantau Laporan &amp; Perkembangan Program
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          )}
        </section>
      ) : (
        <section className="rounded-2xl bg-surface p-6 sm:p-8 ring-1 ring-danger-border shadow-[var(--shadow-soft)]">
          <div className="flex items-start gap-3">
            <XCircle size={28} weight="fill" className="shrink-0 text-danger" aria-hidden="true" />
            <div>
              <span className="inline-flex rounded-full bg-danger-bg px-3 py-0.5 text-xs font-semibold text-danger">
                Sertifikat Tidak Terdaftar
              </span>
              <h1 className="mt-2 text-xl font-bold tracking-tight text-ink">
                Nomor Sertifikat Tidak Ditemukan
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Nomor <code className="font-mono font-semibold text-ink">{code}</code> tidak
                ditemukan di Wakafin. Pastikan nomor sudah benar atau pindai langsung QR Code pada
                Sertifikat Ikrar Wakaf Digital
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/verify"
              className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              Cek Nomor Lain
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-full bg-surface px-5 text-sm font-semibold text-ink ring-1 ring-border/80 hover:bg-surface-subtle transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
