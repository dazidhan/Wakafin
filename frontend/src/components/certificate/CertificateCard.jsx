import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Printer, ShieldCheck } from '@phosphor-icons/react';
import { formatDateID, formatRupiah } from '../../utils/formatters.js';
import { formatWakafPortion } from '../../utils/calculator.js';

function getNameFontClass(name) {
  const len = String(name || '').trim().length;
  if (len <= 20) return 'text-[7.2cqi]';
  if (len <= 28) return 'text-[5.9cqi]';
  if (len <= 36) return 'text-[4.9cqi]';
  return 'text-[4.1cqi]';
}

export function CertificateCard({ certificate, showPrintButton = true }) {
  const [copied, setCopied] = useState(false);

  const verifyUrl = `${window.location.origin}/verify/${certificate.certificate_code}`;
  const nazhirName =
    certificate.campaign?.nazhir_name ||
    certificate.campaign?.nazhir?.organization_name ||
    'Nazhir Amanah Nusantara';
  const campaignTitle = certificate.campaign?.title || 'Program Wakaf Wakafin';
  const portionText = formatWakafPortion({
    amount: certificate.amount,
    packageQty: certificate.package_qty,
    unitPrice: certificate.campaign?.unit_price,
    unitName: certificate.package_label || certificate.campaign?.unit_name || '',
    compact: !certificate.package_label,
  });

  const isLongCopy = campaignTitle.length + nazhirName.length + portionText.length > 92;

  const handleCopyVerifyUrl = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(verifyUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // Abaikan jika browser memblokir akses clipboard
    }
  };

  return (
    <div className="space-y-5 print:space-y-0">
      {showPrintButton && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              Sertifikat Ikrar Wakaf Digital
            </h1>
            <p className="text-xs text-ink-secondary">
              Format A4 Landscape siap cetak atau simpan sebagai PDF resmi
            </p>
          </div>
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

      {/* Lembar Sertifikat A4 Landscape (Rasio 2000:1414 persis template Canva) */}
      <article
        aria-label={`Sertifikat Ikrar Wakaf Digital nomor ${certificate.certificate_code} atas nama ${certificate.wakif_name}`}
        className="wakafin-cert-sheet relative mx-auto aspect-[2000/1414] w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-border/70 shadow-[var(--shadow-soft)] select-text"
      >
        {/* Background Template Canva Kosongan (Teroptimasi WebP 2000x1414) */}
        <img
          src="/images/template-sertif-wakafin.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        />

        {/* Zona 1: Nomor Sertifikat — tepat di bawah tulisan SERTIFIKAT */}
        <div className="absolute inset-x-[12%] top-[26.9%] flex items-center justify-center text-center">
          <p className="font-cert-serif text-[1.62cqi] font-normal tracking-[0.04em] text-[#4d4434]">
            NO. {certificate.certificate_code}
          </p>
        </div>

        {/* Zona 2: Nama Asli Wakif — Alex Brush + Gradasi Sirkular Emas tepat di atas garis */}
        <div className="absolute inset-x-[12%] top-[41.2%] flex h-[13.5%] items-end justify-center pb-[0.35cqi] text-center">
          <p
            className={`font-cert-script cert-gold-script max-w-full truncate px-[1.5cqi] leading-[1.15] ${getNameFontClass(
              certificate.wakif_name
            )}`}
          >
            {certificate.wakif_name}
          </p>
        </div>

        {/* Zona 3: Paragraf Akad Dinamis — Libre Baskerville #000000 rapi di atas tanda tangan */}
        <div className="absolute inset-x-[7.8%] top-[56.3%] bottom-[26.5%] flex flex-col items-center justify-start text-center">
          <p
            className={`font-cert-serif text-[#000000] leading-[1.46] ${
              isLongCopy ? 'text-[1.24cqi]' : 'text-[1.35cqi]'
            }`}
          >
            Telah berwakaf uang senilai{' '}
            <strong className="font-bold">{formatRupiah(certificate.amount)}</strong> (
            {portionText}) melalui Wakafin untuk program{' '}
            <strong className="font-bold">{campaignTitle}</strong>
            <br />
            Akad wakaf tercatat pada{' '}
            <strong className="font-bold">{formatDateID(certificate.issued_at)}</strong> bersama
            Nazhir <strong className="font-bold">{nazhirName}</strong> dengan status Sah /
            Terverifikasi dan dikelola sesuai ketentuan perundang-undangan wakaf di Indonesia
            <br />
            <span className="mt-[0.22cqi] inline-block italic">
              Jazakumullahu Khairan Katsiran
            </span>
          </p>
        </div>

        {/* Zona 4: QR Code Verifikasi Publik — Pojok Kiri-Bawah di dalam bingkai emas */}
        <div className="absolute bottom-[7%] left-[5.4%] flex flex-col items-center rounded-[0.8cqi] bg-white/92 px-[0.85cqi] pt-[0.85cqi] pb-[0.65cqi] ring-1 ring-[#cb9037]/45">
          <QRCodeSVG
            value={verifyUrl}
            size={128}
            level="M"
            className="h-[8.4cqi] w-[8.4cqi]"
          />
          <span className="mt-[0.5cqi] font-cert-serif text-[0.74cqi] font-bold leading-none tracking-[0.07em] text-[#4d4434]">
            PINDAI VERIFIKASI
          </span>
        </div>
      </article>

      {/* Strip Info Verifikasi Digital di Bawah Kartu (Khusus Layar, Tidak Ikut Tercetak) */}
      <div className="no-print flex flex-col gap-3 rounded-2xl bg-surface-subtle p-4 ring-1 ring-border/60 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldCheck
            size={20}
            weight="fill"
            className="mt-0.5 shrink-0 text-status-success-text"
            aria-hidden="true"
          />
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-ink">
              Tautan Verifikasi Publik Sertifikat (Tanpa Perlu Login)
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">{verifyUrl}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyVerifyUrl}
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-brand-border hover:text-brand transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check size={14} weight="bold" className="text-status-success-text" aria-hidden="true" />
              Tautan Tersalin
            </>
          ) : (
            <>
              <Copy size={14} aria-hidden="true" />
              Salin Tautan Verifikasi
            </>
          )}
        </button>
      </div>
    </div>
  );
}
