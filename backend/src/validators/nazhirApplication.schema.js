import { z } from 'zod';
import { safeHttpUrl } from './url.schema.js';

const booleanFromForm = z.preprocess((val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'on') return true;
    if (lower === 'false' || lower === '0' || lower === 'off' || lower === '') return false;
  }
  return val;
}, z.boolean({ required_error: 'Persetujuan Pakta Integritas Amanah wajib diisi' }));

export const createNazhirApplicationSchema = z.object({
  organization_name: z
    .string({ required_error: 'Nama lembaga, DKM, atau yayasan wajib diisi' })
    .trim()
    .min(3, 'Nama lembaga minimal 3 karakter')
    .max(160, 'Nama lembaga maksimal 160 karakter'),
  organization_type: z.enum(['DKM_MASJID', 'YAYASAN', 'LEMBAGA_WAKAF'], {
    errorMap: () => ({
      message: 'Jenis lembaga tidak valid',
    }),
  }),
  legal_number: z
    .string({ required_error: 'Nomor SK, akta, atau legalitas lembaga wajib diisi' })
    .trim()
    .min(4, 'Nomor legalitas minimal 4 karakter')
    .max(120, 'Nomor legalitas maksimal 120 karakter'),
  province: z
    .string({ required_error: 'Provinsi lembaga wajib diisi' })
    .trim()
    .min(2, 'Nama provinsi minimal 2 karakter')
    .max(100),
  city: z
    .string({ required_error: 'Kota atau kabupaten lembaga wajib diisi' })
    .trim()
    .min(2, 'Nama kota atau kabupaten minimal 2 karakter')
    .max(100),
  address: z
    .string({ required_error: 'Alamat lengkap lembaga wajib diisi' })
    .trim()
    .min(10, 'Alamat lengkap minimal 10 karakter')
    .max(500),
  phone: z
    .string({ required_error: 'Nomor telepon atau WhatsApp resmi lembaga wajib diisi' })
    .trim()
    .min(8, 'Nomor telepon minimal 8 karakter')
    .max(40),
  profile_summary: z
    .string({ required_error: 'Profil singkat lembaga wajib diisi' })
    .trim()
    .min(20, 'Profil singkat lembaga minimal 20 karakter')
    .max(1000),
  legal_document_url: safeHttpUrl('Tautan dokumen legalitas harus menggunakan tautan HTTPS yang valid').optional(),
  bank_name: z
    .string({ required_error: 'Nama bank resmi lembaga wajib diisi' })
    .trim()
    .min(3, 'Nama bank minimal 3 karakter')
    .max(100),
  bank_account_number: z
    .string({ required_error: 'Nomor rekening resmi lembaga wajib diisi' })
    .trim()
    .min(6, 'Nomor rekening minimal 6 karakter')
    .max(60),
  bank_account_holder: z
    .string({ required_error: 'Nama pemilik rekening lembaga wajib diisi' })
    .trim()
    .min(3, 'Nama pemilik rekening lembaga minimal 3 karakter')
    .max(160),
  integrity_accepted: booleanFromForm,
});

export const adminNazhirApplicationQuerySchema = z.object({
  status: z.enum(['ALL', 'PENDING', 'APPROVED', 'REJECTED']).optional().default('ALL'),
});

export const reviewDecisionSchema = z
  .object({
    decision: z.enum(['APPROVE', 'REJECT'], {
      errorMap: () => ({ message: 'Keputusan peninjauan tidak valid' }),
    }),
    review_note: z
      .string()
      .trim()
      .max(1000, 'Catatan peninjauan maksimal 1000 karakter')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'REJECT' && (!data.review_note || data.review_note.trim().length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['review_note'],
        message: 'Alasan penolakan wajib diisi minimal 10 karakter',
      });
    }
  });
