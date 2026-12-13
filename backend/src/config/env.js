import 'dotenv/config';
import { z } from 'zod';

const DEV_FALLBACK_JWT_SECRET = 'wakafin-dev-secret-change-in-production-32chars';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    FRONTEND_URL: z.string().default('http://localhost:5173'),
    DATABASE_URL: z.string().optional(),
    DIRECT_URL: z.string().optional(),
    JWT_SECRET: z
      .string()
      .min(16, 'JWT_SECRET minimal 16 karakter')
      .default(DEV_FALLBACK_JWT_SECRET),
    JWT_EXPIRES_IN: z.string().default('7d'),
    SUPABASE_URL: z.string().optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
    SUPABASE_BUCKET: z.string().default('wakafin-assets'),
    SUPABASE_PRIVATE_BUCKET: z.string().default('wakafin-private'),
    MIDTRANS_SERVER_KEY: z.string().optional(),
    MIDTRANS_SIGNATURE_KEY: z.string().optional(),
    MIDTRANS_CLIENT_KEY: z.string().optional(),
    MIDTRANS_IS_PRODUCTION: z
      .enum(['true', 'false'])
      .default('false')
      .transform((val) => val === 'true'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET === DEV_FALLBACK_JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET wajib diset secara eksplisit dan tidak boleh memakai nilai default pada production',
      });
    }
  });

export function validateEnvObject(rawEnv) {
  return envSchema.safeParse(rawEnv);
}

const parsed = validateEnvObject(process.env);

if (!parsed.success) {
  console.error('Konfigurasi environment tidak valid:', parsed.error.flatten().fieldErrors);
  throw new Error('Konfigurasi environment tidak valid.');
}

export const env = Object.freeze(parsed.data);
