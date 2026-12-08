import { z } from 'zod';

export const checkoutSchema = z.object({
  campaign_id: z
    .string({ required_error: 'ID kampanye wajib diisi.' })
    .uuid('Format ID kampanye tidak valid.'),
  package_qty: z.coerce
    .number({ invalid_type_error: 'Jumlah paket harus berupa angka.' })
    .int('Jumlah paket harus bilangan bulat.')
    .min(1, 'Minimal 1 paket wakaf.'),
  ikrar_accepted: z.boolean({ required_error: 'Persetujuan Lafaz Ikrar Wakaf wajib diisi.' }),
  is_anonymous: z.boolean().optional().default(false),
});
