import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ArrowRight,
  EnvelopeSimple,
  QrCode,
  Scales,
  ShieldCheck,
} from '@phosphor-icons/react';

const GOVERNANCE_PILLARS = [
  {
    code: '01',
    title: '100% untuk Fasilitas Umat',
    desc: 'Seluruh dana wakaf digunakan untuk mewujudkan fasilitas bermanfaat sesuai akad yang Anda setujui',
  },
  {
    code: '02',
    title: 'Catatan Dana & Bukti Belanja Terbuka',
    desc: 'Setiap wakaf masuk tercatat otomatis setelah pembayaran berhasil. Setiap belanja pengadaan wajib disertai foto kuitansi resmi',
  },
  {
    code: '03',
    title: 'Tanggung Jawab Penuh Jika Target Belum Tercapai',
    desc: 'Jika hingga batas waktu target belum tercapai, Nazhir wajib menyampaikan laporan penyesuaian atau pengalihan ke program sejenis secara terbuka',
  },
];

const EASY_STEPS = [
  {
    step: '01',
    title: 'Pilih Program & Nominal',
    desc: 'Pilih program wakaf yang ingin Anda dukung, lalu isi nominal bebas mulai Rp 10.000 atau pilih paket wakaf yang tersedia',
  },
  {
    step: '02',
    title: 'Setujui Ikrar & Bayar',
    desc: 'Baca dan setujui lafaz ikrar wakaf, lalu selesaikan pembayaran via QRIS, Virtual Account, atau e-Wallet',
  },
  {
    step: '03',
    title: 'Terima Sertifikat Resmi',
    desc: 'Sertifikat Ikrar Wakaf Digital langsung terbit dilengkapi QR Code yang dapat diverifikasi siapa saja tanpa perlu masuk akun',
  },
  {
    step: '04',
    title: 'Ikuti Kabar Manfaat Aset',
    desc: 'Pantau perkembangan pembangunan, foto lapangan, hingga perawatan fasilitas langsung di halaman program',
  },
];

const COMMITMENTS = [
  'Membuka akses patungan wakaf mulai Rp 10.000 agar mahasiswa, keluarga, dan masyarakat luas dapat berpartisipasi kapan saja',
  'Menyediakan bukti akad resmi berupa sertifikat digital dilengkapi QR Code serta laporan keuangan yang terbuka bagi publik',
  'Mendampingi Nazhir lokal melaporkan pembangunan hingga perawatan fasilitas agar manfaatnya nyata dirasakan warga',
];

export function AboutPage() {
  const { user, isAuthenticated } = useAuth();

  const roleCta = !isAuthenticated
    ? { to: '/register', label: 'Daftar Akun Wakif' }
    : user?.role === 'WAKIF'
      ? { to: '/ajukan-nazhir', label: 'Daftar Jadi Nazhir' }
      : user?.role === 'SUPER_ADMIN'
        ? { to: '/admin', label: 'Buka Panel Admin' }
        : { to: '/nazhir', label: 'Buka Panel Nazhir' };

  return (
    <main>
      {/* Header Editorial */}
      <section className="border-b border-border/70 bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl leading-tight">
              Amanah menjaga kebaikan agar manfaatnya mengalir lintas generasi
            </h1>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink-secondary">
              Wakafin adalah platform Wakaf Melalui Uang yang mempertemukan kebaikan Anda dengan
              Nazhir lokal terverifikasi. Bersama, kita wujudkan fasilitas ibadah, air bersih,
              pendidikan, dan layanan sosial yang terbuka laporannya
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-xs"
            >
              Jelajahi Program Wakaf
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              to="/verify"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold text-ink ring-1 ring-border/80 hover:bg-surface-muted/50 transition-colors"
            >
              <QrCode size={17} className="text-brand" aria-hidden="true" />
              Verifikasi Sertifikat
            </Link>
            <Link
              to={roleCta.to}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-soft px-5 text-sm font-semibold text-brand ring-1 ring-brand-border/80 hover:bg-brand hover:text-white transition-colors"
            >
              <ShieldCheck size={17} weight="bold" aria-hidden="true" />
              {roleCta.label}
            </Link>
          </div>
        </div>
      </section>

      {/* Visi & Komitmen (Editorial Split Tanpa Kotak Kaku) */}
      <section className="bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-snug">
                Menjadikan wakaf fasilitas umat mudah dijangkau, jelas akadnya, dan tepercaya bagi
                seluruh lapisan masyarakat
              </h2>
              <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand">
                <Scales size={16} className="shrink-0" aria-hidden="true" />
                <span>Selaras Prinsip Wakaf · UU No. 41 Tahun 2004</span>
              </p>
            </div>

            <div className="lg:col-span-7">
              <ol className="divide-y divide-border/70 border-t border-b border-border/70">
                {COMMITMENTS.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-4 py-5">
                    <span className="font-display text-sm font-bold text-brand tabular-nums pt-0.5">
                      0{idx + 1}
                    </span>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-ink-secondary">
                      {text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Prinsip Penjagaan Dana (Editorial List Bernomor) */}
      <section className="border-t border-border/70 bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-snug">
                Bagaimana dana wakaf Anda dijaga dan disalurkan?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Setiap lembaga Nazhir melalui verifikasi legalitas oleh Tim Wakafin sebelum dapat
                mengelola program dan mencairkan dana pengadaan
              </p>
            </div>

            <div className="lg:col-span-8">
              <ol className="divide-y divide-border/70 rounded-2xl bg-surface px-6 sm:px-8 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
                {GOVERNANCE_PILLARS.map((item) => (
                  <li
                    key={item.code}
                    className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6"
                  >
                    <span className="font-display text-lg font-bold text-brand sm:col-span-1">
                      {item.code}
                    </span>
                    <div className="sm:col-span-11">
                      <h3 className="text-base font-bold text-ink">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Alur Berwakaf */}
      <section id="cara-kerja" className="border-t border-border/70 bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Empat langkah sederhana menunaikan wakaf di Wakafin
            </h2>
          </div>

          <ol className="mt-8 grid grid-cols-1 gap-8 border-t border-border/70 pt-8 md:grid-cols-2 lg:grid-cols-4">
            {EASY_STEPS.map((item) => (
              <li key={item.step} className="space-y-2">
                <span className="font-display text-sm font-bold text-brand">{item.step}</span>
                <h3 className="text-base font-bold text-ink">{item.title}</h3>
                <p className="text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Kanal Keberatan & Pengaduan (Ringkas — Tidak Menduplikasi Footer) */}
      <section className="border-t border-brand-border/50 bg-brand-soft/60 py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                Kanal Keberatan &amp; Klarifikasi Laporan Wakaf
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Menemukan ketidaksesuaian laporan pengeluaran, kendala sertifikat, atau memiliki
                pertanyaan terkait akad program? Hubungi Tim Wakafin langsung untuk peninjauan
                segera
              </p>
            </div>

            <a
              href="mailto:layanan@wakafin.id"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover transition-colors sm:self-center shadow-xs"
            >
              <EnvelopeSimple size={17} weight="bold" aria-hidden="true" />
              layanan@wakafin.id
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
