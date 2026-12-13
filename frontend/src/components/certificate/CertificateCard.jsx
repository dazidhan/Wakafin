import { QRCodeSVG } from 'qrcode.react';
import { Printer, SealCheck, ShieldCheck } from '@phosphor-icons/react';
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
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer"
          >
            <Printer size={18} weight="bold" aria-hidden="true" />
            Cetak / Simpan PDF
          </button>
        </div>
      )}

      <article className="rounded-lg border-2 border-brand bg-surface p-6 sm:p-10">
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-brand text-white">
              <ShieldCheck size={22} weight="bold" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                Sertifikat Ikrar Wakaf Digital
              </p>
              <h1 className="text-xl font-extrabold tracking-tight text-ink">Wakafin</h1>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-ink-muted">Nomor Registrasi Sertifikat</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-ink">
              {certificate.certificate_code}
            </p>
          </div>
        </div>

        <div className="py-8">
          <p className="text-xs font-medium text-ink-muted">Diberikan secara sah kepada Wakif:</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {certificate.wakif_name}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-lg border border-border bg-surface-subtle p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-ink-muted">Nominal Wakaf</p>
              <p className="mt-1 font-mono text-lg font-bold text-brand tabular-nums">
                {formatRupiah(certificate.amount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Porsi Unit Aset</p>
              <p className="mt-1 text-sm font-bold text-ink">
                {formatWakafPortion({
                  amount: certificate.amount,
                  packageQty: certificate.package_qty,
                  unitPrice: certificate.campaign?.unit_price,
                  unitName: certificate.package_label || certificate.campaign?.unit_name || '',
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Tanggal Ikrar Sah</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {formatDateID(certificate.issued_at)}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-md border border-brand-border bg-brand-soft/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand">
              Lafaz Ikrar Wakaf Melalui Uang
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              &ldquo;Bismillahirrahmanirrahim, saya <strong>{certificate.wakif_name}</strong>{' '}
              dengan sadar dan ikhlas telah menyerahkan dana wakaf melalui uang sebesar{' '}
              <strong className="font-mono tabular-nums">
                {formatRupiah(certificate.amount)}
              </strong>{' '}
              melalui Nazhir terverifikasi <strong>{nazhirName}</strong> untuk pengadaan aset fisik
              kekal pada program{' '}
              <strong>{certificate.campaign?.title || 'Program Wakaf Wakafin'}</strong> karena Allah
              SWT&rdquo;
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

        <div className="flex flex-col gap-6 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs leading-relaxed text-ink-secondary max-w-md">
            <p className="font-semibold text-ink">Verifikasi Keabsahan Publik</p>
            <p className="mt-1">
              Pindai QR Code di samping atau buka tautan verifikasi untuk memeriksa keaslian
              sertifikat ini secara langsung tanpa perlu login
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-ink-muted break-all">{verifyUrl}</p>
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-md border border-border bg-surface p-3">
            <QRCodeSVG value={verifyUrl} size={112} level="M" />
            <span className="mt-2 font-mono text-[10px] font-semibold text-ink-muted">
              SCAN VERIFIKASI
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
