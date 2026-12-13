import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Nama lengkap wajib diisi' })
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(120, 'Nama lengkap maksimal 120 karakter'),
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(255),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi' })
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(100, 'Kata sandi maksimal 100 karakter'),
  province: z
    .string({ required_error: 'Provinsi wajib diisi' })
    .trim()
    .min(2, 'Provinsi minimal 2 karakter')
    .max(100),
  city: z
    .string({ required_error: 'Kota/Kabupaten wajib diisi' })
    .trim()
    .min(2, 'Kota/Kabupaten minimal 2 karakter')
    .max(100),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .trim()
    .toLowerCase()
    .email('Format email tidak valid'),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi' })
    .min(1, 'Kata sandi wajib diisi'),
});

export const domicileSchema = z.object({
  province: z
    .string({ required_error: 'Provinsi wajib diisi' })
    .trim()
    .min(2, 'Provinsi minimal 2 karakter')
    .max(100),
  city: z
    .string({ required_error: 'Kota/Kabupaten wajib diisi' })
    .trim()
    .min(2, 'Kota/Kabupaten minimal 2 karakter')
    .max(100),
});

export const changePasswordSchema = z
  .object({
    current_password: z
      .string({ required_error: 'Kata sandi saat ini wajib diisi' })
      .min(1, 'Kata sandi saat ini wajib diisi'),
    new_password: z
      .string({ required_error: 'Kata sandi baru wajib diisi' })
      .min(8, 'Kata sandi baru minimal 8 karakter')
      .max(100, 'Kata sandi baru maksimal 100 karakter'),
  })
  .refine((data) => data.current_password !== data.new_password, {
    message: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini',
    path: ['new_password'],
  });
