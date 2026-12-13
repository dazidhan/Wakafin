import { QRCodeSVG } from 'qrcode.react';
import { Printer, SealCheck } from '@phosphor-icons/react';
import { formatDateID, formatRupiah } from '../../utils/formatters.js';
import { formatWakafPortion } from '../../utils/calculator.js';

export function CertificateCard({ certificate, showPrintButton = true }) {
  const verifyUrl = `${window.location.origin}/verify/${certificate.certificate_code}`;
  const nazhirName =
    certificate.campaign?.nazhir_name ||
    certificate.campaign?.nazhir?.organization_name ||
    'Nazhir Amanah Nusantara';

  return (
    <div className="space-y-4">
      {showPrintButton && (
        <div className="no-print flex justify-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer shadow-xs"
          >
            <Printer size={18} weight="bold" aria-hidden="true" />
            Cetak / Simpan PDF
          </button>
        </div>
      )}

      <article className="rounded-2xl border-2 border-brand bg-surface p-6 sm:p-10 shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo-wakafin2.png"
              alt="Logo Wakafin"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-brand">
                Sertifikat Ikrar Wakaf Digital
              </p>
              <h1 className="text-xl font-bold tracking-tight text-ink">Wakafin</h1>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-ink-muted">Nomor Sertifikat</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-ink">
              {certificate.certificate_code}
            </p>
          </div>
        </div>

        <div className="py-8">
          <p className="text-xs font-medium text-ink-muted">Diberikan kepada:</p>
          <p className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {certificate.wakif_name}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-surface-subtle p-5 sm:grid-cols-3 sm:divide-x sm:divide-border/70">
            <div>
              <p className="text-xs text-ink-muted">Nominal Wakaf</p>
              <p className="mt-1 font-display text-xl font-bold text-brand tabular-nums">
                {formatRupiah(certificate.amount)}
              </p>
            </div>
            <div className="sm:pl-5">
              <p className="text-xs text-ink-muted">Paket / Peruntukan</p>
              <p className="mt-1 text-sm font-bold text-ink">
                {formatWakafPortion({
                  amount: certificate.amount,
                  packageQty: certificate.package_qty,
                  unitPrice: certificate.campaign?.unit_price,
                  unitName: certificate.package_label || certificate.campaign?.unit_name || '',
                })}
              </p>
            </div>
            <div className="sm:pl-5">
              <p className="text-xs text-ink-muted">Tanggal Ikrar</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {formatDateID(certificate.issued_at)}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-brand-soft/60 p-5">
            <p className="text-xs font-semibold text-brand">
              Lafaz Ikrar Wakaf Melalui Uang
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              &ldquo;Bismillahirrahmanirrahim, saya <strong>{certificate.wakif_name}</strong>{' '}
              dengan ikhlas telah menyerahkan dana Wakaf Melalui Uang sebesar{' '}
              <strong className="font-display tabular-nums">
                {formatRupiah(certificate.amount)}
              </strong>{' '}
              melalui Nazhir terverifikasi <strong>{nazhirName}</strong> untuk pengadaan aset pada
              program <strong>{certificate.campaign?.title || 'Program Wakaf Wakafin'}</strong>{' '}
              karena Allah SWT&rdquo;
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
              <SealCheck
                size={15}
                weight="fill"
                className="shrink-0 text-status-success-text"
                aria-hidden="true"
              />
              <span>Nazhir Penerima Amanah: {nazhirName}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-6 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs leading-relaxed text-ink-secondary max-w-md">
            <p className="font-semibold text-ink">Verifikasi Keaslian Sertifikat</p>
            <p className="mt-1">
              Pindai QR Code di samping atau buka tautan berikut untuk memeriksa keaslian
              sertifikat ini tanpa perlu masuk akun
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-ink-muted break-all">{verifyUrl}</p>
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-xl bg-surface-subtle p-3.5">
            <QRCodeSVG value={verifyUrl} size={112} level="M" />
            <span className="mt-2 font-mono text-[10px] font-semibold text-ink-muted">
              PINDAI KODE QR
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
