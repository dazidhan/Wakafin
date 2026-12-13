import { z } from 'zod';

export const adminUserQuerySchema = z.object({
  role: z.enum(['ALL', 'WAKIF', 'NAZHIR', 'SUPER_ADMIN']).optional().default('ALL'),
  search: z.string().trim().max(120).optional(),
});

export const createNazhirSchema = z.object({
  name: z
    .string({ required_error: 'Nama lembaga atau Nazhir wajib diisi' })
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(120),
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .trim()
    .email('Format email tidak valid')
    .max(255),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi' })
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(100),
  province: z.string().trim().min(2).max(100).optional().default('DKI Jakarta'),
  city: z.string().trim().min(2).max(100).optional().default('Jakarta Selatan'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['WAKIF', 'NAZHIR'], {
    errorMap: () => ({ message: 'Peran yang dipilih hanya diperbolehkan Wakif atau Nazhir' }),
  }),
});

export const updateUserStatusSchema = z.object({
  is_active: z.boolean({ required_error: 'Status aktif akun wajib berupa nilai benar atau salah' }),
});

export const adminDonationQuerySchema = z.object({
  status: z.enum(['ALL', 'PENDING', 'SETTLEMENT', 'EXPIRED', 'FAILED']).optional().default('ALL'),
  campaign_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(100),
});

export const auditLogQuerySchema = z.object({
  action: z.string().trim().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(100),
});
