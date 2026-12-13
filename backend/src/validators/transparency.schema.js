import { z } from 'zod';
import { safeHttpUrl } from './url.schema.js';

export const ledgerQuerySchema = z.object({
  type: z.enum(['ALL', 'MASUK', 'KELUAR']).optional().default('ALL'),
});

export const createExpenseSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Nominal pengeluaran harus berupa angka' })
    .int('Nominal pengeluaran harus bilangan bulat rupiah')
    .positive('Nominal pengeluaran harus lebih dari 0'),
  description: z
    .string({ required_error: 'Keterangan pengeluaran wajib diisi' })
    .trim()
    .min(5, 'Keterangan pengeluaran minimal 5 karakter')
    .max(500),
  receipt_url: safeHttpUrl('Tautan nota belanja harus menggunakan tautan HTTPS yang valid').optional(),
});

export const createMilestoneSchema = z.object({
  phase: z.enum(['PENGADAAN', 'AKTIF', 'PEMELIHARAAN'], {
    errorMap: () => ({
      message: 'Tahap progres harus Pengadaan, Aset Beroperasi, atau Pemeliharaan',
    }),
  }),
  title: z
    .string({ required_error: 'Judul progres aset wajib diisi' })
    .trim()
    .min(5, 'Judul progres minimal 5 karakter')
    .max(200),
  description: z
    .string({ required_error: 'Deskripsi progres aset wajib diisi' })
    .trim()
    .min(10, 'Deskripsi progres minimal 10 karakter')
    .max(1000),
  photo_url: safeHttpUrl('Tautan foto lapangan harus menggunakan tautan HTTPS yang valid').optional(),
});

export const updateCampaignStatusSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('EXTEND_DEADLINE'),
    new_deadline: z
      .string({ required_error: 'Tanggal tenggat baru wajib diisi' })
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Format tanggal tenggat tidak valid'),
  }),
  z.object({
    action: z.literal('CLOSE_CAMPAIGN'),
    closure_note: z.string().trim().max(1000).optional(),
  }),
]);
