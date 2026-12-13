import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';

export function WhyWakafinBento() {
  return (
    <section id="mengapa-wakafin" className="bg-[#EFEAE0] py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Two-Tone Editorial Header (Opsi 1) */}
        <div className="mx-auto max-w-2xl text-center">
          {/* <span className="inline-flex items-center rounded-full bg-surface px-4 py-1.5 text-xs font-semibold text-brand ring-1 ring-brand-border/70 shadow-2xs">
            Mengapa Wakafin
          </span> */}
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[42px] leading-[1.1]">
            <span className="block text-ink">Berwakaf lebih tenang,</span>
            <span className="block text-brand">amanah dari akad hingga manfaat</span>
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-[15px] sm:text-base leading-relaxed text-ink-secondary">
            Mudah diikuti siapa saja, jelas akadnya, dan terbuka laporannya hingga manfaat
            fasilitas dirasakan langsung oleh warga
          </p>
        </div>

        {/* Asymmetric 6-Card Bento Grid — Dense, Bold 3D Scale (Reference Image 2) */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Card 1: Tall Left — Akad Jelas & Sertifikat Resmi */}
          <article className="group flex flex-col justify-between overflow-hidden rounded-[24px] bg-surface p-6 sm:p-7 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-4 md:row-span-2">
            <div className="flex flex-1 items-center justify-center">
              <img
                src="/images/bento/bento-certificate.jpg"
                alt="Ilustrasi gulungan sertifikat ikrar wakaf resmi"
                loading="lazy"
                className="h-56 w-56 sm:h-64 sm:w-64 lg:h-72 lg:w-72 -my-3 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:-rotate-2"
              />
            </div>

            <div className="mt-4">
              <h3 className="text-[24px] lg:text-[26px] font-bold leading-[1.16] text-ink">
                Akad Jelas &amp; Sertifikat Resmi
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-secondary">
                Setiap niat wakaf diawali lafaz ikrar sah dan langsung tercatat dalam sertifikat
                digital dilengkapi QR Code yang dapat diverifikasi siapa saja
              </p>
            </div>
          </article>

          {/* Card 2: Wide Top-Right — Patungan Ringan Mulai Rp 10.000 */}
          <article className="group flex flex-col justify-between gap-4 overflow-hidden rounded-[24px] bg-surface p-6 sm:flex-row sm:items-center sm:p-7 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-8">
            <div className="flex-1 min-w-0">
              <h3 className="text-[24px] lg:text-[26px] font-bold leading-[1.16] text-ink">
                Patungan Ringan Mulai Rp 10.000
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-secondary">
                Siapa pun bisa ikut berwakaf tanpa menunggu dana besar. Cukup sesuaikan nominal
                dengan kemampuan Anda hari ini
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-center sm:-mr-3 sm:-my-5">
              <img
                src="/images/bento/bento-coins.jpg"
                alt="Ilustrasi koin emas patungan wakaf mikro"
                loading="lazy"
                className="h-48 w-48 sm:h-56 sm:w-56 lg:h-60 lg:w-60 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:rotate-2"
              />
            </div>
          </article>

          {/* Card 3: Mid-Left — Kabar Lapangan Terbuka */}
          <article className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-4">
            <div className="relative z-10">
              <h3 className="text-[21px] sm:text-[22px] font-bold leading-[1.2] text-ink">
                Kabar Lapangan Terbuka
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-secondary">
                Catatan dana masuk, bukti belanja, hingga foto perkembangan di lapangan dapat Anda
                pantau langsung
              </p>
            </div>

            <div className="mt-2 flex justify-end -mr-3 -mb-4">
              <img
                src="/images/bento/bento-ledger.jpg"
                alt="Ilustrasi buku kas transparansi dan nota belanja"
                loading="lazy"
                className="h-40 w-40 sm:h-44 sm:w-44 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:-rotate-2"
              />
            </div>
          </article>

          {/* Card 4: Mid-Right — Manfaat Aset Berkelanjutan */}
          <article className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-4">
            <div className="relative z-10">
              <h3 className="text-[21px] sm:text-[22px] font-bold leading-[1.2] text-ink">
                Manfaat Aset Berkelanjutan
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-secondary">
                Setelah target terpenuhi, pembangunan hingga perawatan fasilitas terus dilaporkan
                agar manfaatnya dirasakan warga
              </p>
            </div>

            <div className="mt-2 flex justify-end -mr-3 -mb-4">
              <img
                src="/images/bento/bento-mosque.jpg"
                alt="Ilustrasi miniatur fasilitas masjid dan sumber air wakaf"
                loading="lazy"
                className="h-40 w-40 sm:h-44 sm:w-44 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:rotate-2"
              />
            </div>
          </article>

          {/* Card 5: Wide Bottom-Left — Prinsip Pengelolaan Amanah */}
          <article className="group flex flex-col justify-between gap-4 overflow-hidden rounded-[24px] bg-surface p-6 sm:flex-row sm:items-center sm:p-7 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-8">
            <div className="flex-1 min-w-0">
              <h3 className="text-[24px] lg:text-[26px] font-bold leading-[1.16] text-ink">
                Prinsip Pengelolaan Amanah
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-secondary">
                Mengacu pada UU Wakaf No. 41 Tahun 2004, setiap dana wakaf diwujudkan menjadi
                fasilitas bermanfaat jangka panjang dengan laporan yang terbuka
              </p>
              <Link
                to="/tentang-kami"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
              >
                Pelajari cara kerja kami
                <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex shrink-0 items-center justify-center sm:-mr-3 sm:-my-5">
              <img
                src="/images/bento/bento-amanah.jpg"
                alt="Ilustrasi perisai amanah dan timbangan keadilan tata kelola wakaf"
                loading="lazy"
                className="h-48 w-48 sm:h-56 sm:w-56 lg:h-60 lg:w-60 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:-rotate-2"
              />
            </div>
          </article>

          {/* Card 6: Bottom-Right — Terhubung Lintas Nusantara */}
          <article className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-border/45 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:col-span-4">
            <div className="relative z-10">
              <h3 className="text-[21px] sm:text-[22px] font-bold leading-[1.2] text-ink">
                Jangkauan Berbagai Daerah
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-secondary">
                Lihat langsung lokasi program wakaf yang sedang berjalan di berbagai daerah
                Indonesia
              </p>
              <Link
                to="/peta-program"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
              >
                Lihat Peta Program
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-2 flex justify-end -mr-3 -mb-4">
              <img
                src="/images/bento/bento-map.jpg"
                alt="Ilustrasi peta sebaran program wakaf Nusantara"
                loading="lazy"
                className="h-40 w-40 sm:h-44 sm:w-44 object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105 group-hover:rotate-2"
              />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
