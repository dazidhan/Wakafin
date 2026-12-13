import { z } from 'zod';
import { safeHttpUrl } from './url.schema.js';

const positiveMoney = z.coerce
  .number({ invalid_type_error: 'Nominal harus berupa angka' })
  .int('Nominal harus berupa bilangan bulat rupiah')
  .positive('Nominal harus lebih dari 0');

const unitPackageItemSchema = z.object({
  id: z.string().trim().min(1).max(40).optional(),
  name: z
    .string({ required_error: 'Nama opsi paket wajib diisi' })
    .trim()
    .min(2, 'Nama opsi paket minimal 2 karakter')
    .max(100, 'Nama opsi paket maksimal 100 karakter'),
  price: positiveMoney,
});

const optionalUnitPackages = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}, z.array(unitPackageItemSchema).min(1, 'Minimal 1 opsi paket aset').max(4, 'Maksimal 4 opsi paket aset per program').optional());

const optionalLocationName = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const trimmed = String(val).trim();
    return trimmed === '' ? null : trimmed;
  },
  z
    .string()
    .min(2, 'Nama lokasi minimal 2 karakter')
    .max(160, 'Nama lokasi maksimal 160 karakter')
    .nullable()
    .optional()
);

function optionalCoordinate(min, max, label) {
  return z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (val === null || String(val).trim() === '') return null;
      return val;
    },
    z.coerce
      .number({ invalid_type_error: `${label} harus berupa angka desimal` })
      .min(min, `${label} harus di antara ${min} hingga ${max}`)
      .max(max, `${label} harus di antara ${min} hingga ${max}`)
      .nullable()
      .optional()
  );
}

const optionalLatitude = optionalCoordinate(-90, 90, 'Garis lintang');
const optionalLongitude = optionalCoordinate(-180, 180, 'Garis bujur');

function validateCoordinatePair(data, ctx) {
  const hasLat = typeof data.latitude === 'number';
  const hasLng = typeof data.longitude === 'number';
  if (hasLat !== hasLng) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [hasLat ? 'longitude' : 'latitude'],
      message: 'Titik lokasi peta belum lengkap, silakan pilih ulang lokasi pada peta',
    });
  }
}

export const campaignQuerySchema = z.object({
  status: z.enum(['PENGGALANGAN', 'TERDANAI', 'AKTIF', 'DITUTUP']).optional(),
});

export const myCampaignQuerySchema = z.object({
  status: z
    .enum([
      'ALL',
      'MENUNGGU_PERSETUJUAN',
      'DITOLAK',
      'PENGGALANGAN',
      'TERDANAI',
      'AKTIF',
      'DITUTUP',
    ])
    .optional(),
});

export const createCampaignSchema = z
  .object({
    title: z
      .string({ required_error: 'Judul program wakaf wajib diisi' })
      .trim()
      .min(5, 'Judul program wakaf minimal 5 karakter')
      .max(200),
    description: z
      .string({ required_error: 'Deskripsi program wakaf wajib diisi' })
      .trim()
      .min(10, 'Deskripsi program wakaf minimal 10 karakter'),
    banner_url: safeHttpUrl('Tautan foto sampul harus menggunakan tautan HTTPS yang valid').optional(),
    target_amount: positiveMoney,
    unit_name: z
      .string({ required_error: 'Nama paket aset wajib diisi' })
      .trim()
      .min(2, 'Nama paket aset minimal 2 karakter')
      .max(100)
      .optional(),
    unit_price: positiveMoney.optional(),
    unit_packages: optionalUnitPackages,
    deadline: z
      .string({ required_error: 'Tenggat waktu wajib diisi' })
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Format tanggal tenggat tidak valid'),
    nazhir_contact: z
      .string({ required_error: 'Kontak resmi Nazhir wajib diisi' })
      .trim()
      .min(5, 'Kontak resmi Nazhir minimal 5 karakter')
      .max(200),
    location_name: optionalLocationName,
    latitude: optionalLatitude,
    longitude: optionalLongitude,
  })
  .superRefine((data, ctx) => {
    const packages = Array.isArray(data.unit_packages) && data.unit_packages.length > 0
      ? data.unit_packages
      : null;

    if (!packages && (!data.unit_name || !data.unit_price)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unit_name'],
        message: 'Isi minimal 1 opsi paket aset (nama & harga paket)',
      });
    }

    if (packages) {
      for (const pkg of packages) {
        if (data.target_amount < pkg.price) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['unit_packages'],
            message: `Harga paket "${pkg.name}" tidak boleh melebihi target dana program`,
          });
        }
      }
    } else if (data.unit_price && data.target_amount < data.unit_price) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['target_amount'],
        message: 'Target dana harus lebih besar atau sama dengan harga paket utama',
      });
    }
    validateCoordinatePair(data, ctx);
  });

export const updateCampaignSchema = z
  .object({
    title: z.string().trim().min(5).max(200).optional(),
    description: z.string().trim().min(10).optional(),
    banner_url: safeHttpUrl('Tautan foto sampul harus menggunakan tautan HTTPS yang valid').optional(),
    target_amount: positiveMoney.optional(),
    unit_name: z.string().trim().min(2).max(100).optional(),
    unit_price: positiveMoney.optional(),
    unit_packages: optionalUnitPackages,
    deadline: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Format tanggal tenggat tidak valid')
      .optional(),
    nazhir_contact: z.string().trim().min(5).max(200).optional(),
    location_name: optionalLocationName,
    latitude: optionalLatitude,
    longitude: optionalLongitude,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.latitude !== undefined || data.longitude !== undefined) {
      validateCoordinatePair(data, ctx);
    }
  });
