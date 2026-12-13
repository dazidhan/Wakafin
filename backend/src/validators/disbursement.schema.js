import { z } from 'zod';
import { safeHttpUrl } from './url.schema.js';

export const createDisbursementSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Nominal pencairan harus berupa angka' })
    .int('Nominal pencairan harus berupa bilangan bulat rupiah')
    .min(10000, 'Minimal nominal pengajuan pencairan adalah Rp 10.000'),
  purpose: z
    .string({ required_error: 'Rencana penggunaan dana pencairan wajib diisi' })
    .trim()
    .min(15, 'Rencana penggunaan dana minimal 15 karakter')
    .max(1000, 'Rencana penggunaan dana maksimal 1000 karakter'),
  bank_name: z.string().trim().min(3).max(100).optional(),
  bank_account_number: z.string().trim().min(6).max(60).optional(),
  bank_account_holder: z.string().trim().min(3).max(160).optional(),
});

export const disbursementQuerySchema = z.object({
  status: z.enum(['ALL', 'PENDING', 'DISBURSED', 'REJECTED']).optional().default('ALL'),
});

export const reviewDisbursementSchema = z
  .object({
    decision: z.enum(['DISBURSE', 'REJECT'], {
      errorMap: () => ({ message: 'Keputusan pencairan dana tidak valid' }),
    }),
    review_note: z
      .string()
      .trim()
      .max(1000, 'Catatan pencairan maksimal 1000 karakter')
      .optional()
      .nullable(),
    transfer_proof_url: safeHttpUrl('Tautan bukti transfer harus menggunakan tautan HTTPS yang valid').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'REJECT' && (!data.review_note || data.review_note.trim().length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['review_note'],
        message: 'Alasan penolakan pencairan wajib diisi minimal 10 karakter',
      });
    }
  });
