import { z } from 'zod';

export const checkoutSchema = z
  .object({
    campaign_id: z
      .string({ required_error: 'ID kampanye wajib diisi.' })
      .uuid('Format ID kampanye tidak valid.'),
    package_qty: z.coerce
      .number({ invalid_type_error: 'Jumlah paket harus berupa angka.' })
      .int('Jumlah paket harus bilangan bulat.')
      .min(1, 'Minimal 1 paket wakaf.')
      .optional(),
    package_index: z.coerce
      .number({ invalid_type_error: 'Pilihan opsi paket harus berupa angka.' })
      .int('Indeks paket harus bilangan bulat.')
      .min(0, 'Indeks paket tidak valid.')
      .max(3, 'Indeks paket maksimal 3.')
      .optional(),
    amount: z.coerce
      .number({ invalid_type_error: 'Nominal wakaf harus berupa angka.' })
      .int('Nominal wakaf harus berupa bilangan bulat Rupiah.')
      .min(1, 'Nominal wakaf harus lebih dari Rp 0.')
      .optional(),
    ikrar_accepted: z.boolean({ required_error: 'Persetujuan Lafaz Ikrar Wakaf wajib diisi.' }),
    is_anonymous: z.boolean().optional().default(false),
    prayer_note: z
      .string()
      .trim()
      .max(400, 'Doa atau harapan maksimal 400 karakter.')
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null)),
  })
  .superRefine((data, ctx) => {
    const hasQty = data.package_qty !== undefined;
    const hasAmount = data.amount !== undefined;

    if (!hasQty && !hasAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amount'],
        message: 'Isi jumlah paket (package_qty) atau nominal bebas (amount).',
      });
    }

    if (hasQty && hasAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amount'],
        message: 'Pilih salah satu mode: jumlah paket atau nominal bebas.',
      });
    }
  });
