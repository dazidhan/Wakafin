import { z } from 'zod';

const positiveMoney = z.coerce
  .number({ invalid_type_error: 'Nominal harus berupa angka.' })
  .int('Nominal harus berupa bilangan bulat rupiah.')
  .positive('Nominal harus lebih dari 0.');

export const campaignQuerySchema = z.object({
  status: z.enum(['PENGGALANGAN', 'TERDANAI', 'AKTIF', 'DITUTUP']).optional(),
});

export const createCampaignSchema = z
  .object({
    title: z
      .string({ required_error: 'Judul kampanye wajib diisi.' })
      .trim()
      .min(5, 'Judul kampanye minimal 5 karakter.')
      .max(200),
    description: z
      .string({ required_error: 'Deskripsi kampanye wajib diisi.' })
      .trim()
      .min(10, 'Deskripsi kampanye minimal 10 karakter.'),
    banner_url: z.string().trim().url('URL banner tidak valid.').optional(),
    target_amount: positiveMoney,
    unit_name: z
      .string({ required_error: 'Nama unit aset wajib diisi.' })
      .trim()
      .min(2, 'Nama unit aset minimal 2 karakter.')
      .max(100),
    unit_price: positiveMoney,
    deadline: z
      .string({ required_error: 'Tenggat waktu wajib diisi.' })
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Format tanggal deadline tidak valid.'),
    nazhir_contact: z
      .string({ required_error: 'Kontak resmi Nazhir wajib diisi.' })
      .trim()
      .min(5, 'Kontak resmi Nazhir minimal 5 karakter.')
      .max(200),
  })
  .refine((data) => data.target_amount >= data.unit_price, {
    message: 'Target dana harus lebih besar atau sama dengan harga per unit.',
    path: ['target_amount'],
  });

export const updateCampaignSchema = z
  .object({
    title: z.string().trim().min(5).max(200).optional(),
    description: z.string().trim().min(10).optional(),
    banner_url: z.string().trim().url().optional(),
    target_amount: positiveMoney.optional(),
    unit_name: z.string().trim().min(2).max(100).optional(),
    unit_price: positiveMoney.optional(),
    deadline: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Format tanggal deadline tidak valid.')
      .optional(),
    nazhir_contact: z.string().trim().min(5).max(200).optional(),
  })
  .strict();
