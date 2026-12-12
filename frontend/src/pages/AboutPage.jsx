import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Clock,
  EnvelopeSimple,
  MapPin,
  Phone,
  QrCode,
  Scales,
  ShieldCheck,
} from '@phosphor-icons/react';

const GOVERNANCE_PILLARS = [
  {
    code: '01',
    title: '100% Terarah ke Aset Fisik Kekal',
    desc: 'Dana yang terhimpun pada setiap program dialokasikan khusus untuk mewujudkan fasilitas fisik bagi masyarakat sesuai akad wakaf yang disetujui Wakif',
  },
  {
    code: '02',
    title: 'Pencatatan Masuk Otomatis & Nota Belanja Terbuka',
    desc: 'Pemasukan tercatat otomatis begitu pembayaran terverifikasi lunas dan setiap pengeluaran pengadaan wajib menyertakan foto kuitansi resmi',
  },
  {
    code: '03',
    title: 'Tanggung Jawab Penuh Jika Target Belum Tercapai',
    desc: 'Apabila tenggat waktu berakhir sebelum 100%, pengelola wajib mengumumkan catatan penyesuaian atau pengalihan ke aset sejenis secara terbuka',
  },
];

const EASY_STEPS = [
  {
    step: '01',
    title: 'Pilih Program & Nominal',
    desc: 'Tentukan program kebaikan yang Anda tuju, lalu isi nominal bebas mulai Rp 10.000 atau pilih kelipatan paket aset',
  },
  {
    step: '02',
    title: 'Setujui Ikrar & Bayar',
    desc: 'Baca dan setujui lafaz ikrar wakaf dengan sadar, lalu selesaikan pembayaran melalui QRIS, Virtual Account, atau e-Wallet',
  },
  {
    step: '03',
    title: 'Terima Sertifikat Resmi',
    desc: 'Sertifikat Ikrar Wakaf Digital langsung terbit lengkap dengan QR Code yang dapat diverifikasi siapa saja tanpa perlu masuk akun',
  },
  {
    step: '04',
    title: 'Ikuti Kabar Manfaat Aset',
    desc: 'Pantau realisasi pembangunan, foto lapangan, dan laporan pemeliharaan aset langsung dari halaman program terkait',
  },
];

export function AboutPage() {
  return (
    <main>
      {/* Header Editorial */}
      <section className="border-b border-border bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand">
              <ShieldCheck size={14} weight="bold" aria-hidden="true" />
              Tentang Wakafin
            </span> */}
            <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl leading-tight">
              Amanah menjaga kebaikan agar manfaatnya mengalir lintas generasi
            </h1>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink-secondary">
              Wakafin adalah platform penghimpunan dan pelaporan Wakaf Melalui Uang yang
              menghubungkan niat baik Wakif dengan Nazhir lokal untuk mewujudkan fasilitas ibadah,
              air bersih, pendidikan, dan layanan sosial yang terbuka bagi masyarakat
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              Jelajahi Program Wakaf
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              to="/verify"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-muted/50 transition-colors"
            >
              <QrCode size={17} className="text-brand" aria-hidden="true" />
              Verifikasi Sertifikat Ikrar
            </Link>
            <Link
              to="/ajukan-nazhir"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-border bg-brand-soft px-5 text-sm font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
            >
              <ShieldCheck size={17} weight="bold" aria-hidden="true" />
              Daftar Jadi Nazhir
            </Link>
          </div>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-brand-border bg-brand-soft p-6 sm:p-8 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Visi Kami</p>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink sm:text-2xl leading-snug">
                Menjadikan wakaf aset fisik mudah dijangkau, jelas akadnya, dan terpercaya bagi
                seluruh lapisan masyarakat
              </h2>
              <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-brand-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary">
                <Scales size={16} className="text-brand shrink-0" aria-hidden="true" />
                <span>Selaras Prinsip Wakaf · UU No. 41 Tahun 2004</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-subtle p-6 sm:p-8 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Misi Pengelolaan</p>
              <ul className="mt-4 space-y-4 text-sm leading-relaxed text-ink-secondary">
                <li className="flex items-start gap-3">
                  <CheckCircle
                    size={19}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-status-success-text"
                    aria-hidden="true"
                  />
                  <span>
                    Membuka akses patungan wakaf yang ringan mulai Rp 10.000 agar mahasiswa,
                    keluarga, dan masyarakat luas dapat berpartisipasi kapan saja
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle
                    size={19}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-status-success-text"
                    aria-hidden="true"
                  />
                  <span>
                    Menyediakan bukti akad resmi berupa sertifikat digital ber-QR Code dan catatan
                    keuangan yang selalu dapat diperiksa publik tanpa batas
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle
                    size={19}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-status-success-text"
                    aria-hidden="true"
                  />
                  <span>
                    Mendampingi Nazhir lokal dalam mendokumentasikan pengadaan hingga perawatan aset
                    agar manfaatnya benar-benar dirasakan penerima manfaat
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Bagaimana Dana Dikelola Secara Amanah */}
      <section className="border-t border-border bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Tata Kelola Dana
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Bagaimana dana wakaf Anda dikelola secara amanah
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {GOVERNANCE_PILLARS.map((item) => (
              <article
                key={item.code}
                className="rounded-2xl border border-border bg-surface p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex rounded-lg bg-brand-soft px-2.5 py-1 font-mono text-xs font-bold text-brand border border-brand-border">
                    {item.code}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Langkah Mudah Berwakaf */}
      <section id="cara-kerja" className="border-t border-border bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Alur Sederhana
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Empat langkah mudah menunaikan wakaf di Wakafin
            </h2>
          </div>

          <ol className="mt-8 grid grid-cols-1 divide-y divide-border rounded-2xl border border-border bg-surface-subtle md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {EASY_STEPS.map((item) => (
              <li key={item.step} className="p-6">
                <span className="font-mono text-sm font-bold text-brand">{item.step}</span>
                <h3 className="mt-2 text-base font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Kontak & Kanal Keberatan Resmi */}
      <section className="border-t border-border bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                Layanan &amp; Kanal Keberatan
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
                Hubungi Pengelola Nazhir Wakafin
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Punya pertanyaan seputar akad wakaf, laporan penggunaan dana, atau ingin mengajukan
                konfirmasi? Tim layanan kami siap membantu pada jam operasional resmi
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6 lg:mt-0">
              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
                <EnvelopeSimple size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="text-xs text-ink-muted">Email Resmi</p>
                  <a
                    href="mailto:layanan@wakafin.id"
                    className="font-semibold text-ink hover:text-brand transition-colors"
                  >
                    layanan@wakafin.id
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
                <Phone size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="text-xs text-ink-muted">Telepon / WhatsApp</p>
                  <p className="font-semibold text-ink">+62 21 5088 2026</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
                <Clock size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="text-xs text-ink-muted">Jam Layanan</p>
                  <p className="font-semibold text-ink">Senin – Jumat, 08.00 – 17.00 WIB</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="text-xs text-ink-muted">Kantor Sekretariat</p>
                  <p className="font-semibold text-ink">Jakarta Selatan, DKI Jakarta</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
