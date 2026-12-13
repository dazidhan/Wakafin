import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import { prismaUserRepository } from '../repositories/userRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';

const BCRYPT_ROUNDS = 10;

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: user.isActive !== false,
    province: user.province ?? null,
    city: user.city ?? null,
    created_at: user.createdAt ?? user.created_at ?? null,
  };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export function createAuthService(
  userRepository = prismaUserRepository,
  auditRepository = userRepository === prismaUserRepository ? prismaAuditRepository : null
) {
  return {
    async register({ name, email, password, province, city }) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await userRepository.findByEmail(normalizedEmail);

      if (existing) {
        throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'Email sudah terdaftar. Silakan masuk dengan akun Anda');
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const created = await userRepository.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'WAKIF',
        province: province.trim(),
        city: city.trim(),
      });

      const token = signAccessToken(created);
      return {
        token,
        user: sanitizeUser(created),
      };
    },

    async login({ email, password }) {
      const normalizedEmail = email.trim().toLowerCase();
      const user = await userRepository.findByEmail(normalizedEmail);

      if (!user || !user.passwordHash) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau kata sandi tidak sesuai');
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau kata sandi tidak sesuai');
      }

      if (user.isActive === false) {
        throw new AppError(
          403,
          'ACCOUNT_SUSPENDED',
          'Akun Anda sedang dinonaktifkan oleh Tim Wakafin. Silakan hubungi layanan resmi kami'
        );
      }

      const token = signAccessToken(user);
      return {
        token,
        user: sanitizeUser(user),
      };
    },

    async findAuthUser(userId) {
      return userRepository.findById(userId);
    },

    async getMe(userId) {
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
      }
      return sanitizeUser(user);
    },

    async updateDomicile(userId, { province, city }) {
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
      }
      const updated = await userRepository.updateDomicile(userId, {
        province: province.trim(),
        city: city.trim(),
      });
      return sanitizeUser(updated);
    },

    async changePassword(userId, { current_password, new_password }) {
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
      }

      if (!user.passwordHash) {
        throw new AppError(
          400,
          'PASSWORD_NOT_SET',
          'Kata sandi untuk akun ini belum diatur'
        );
      }

      const isMatch = await bcrypt.compare(current_password, user.passwordHash);
      if (!isMatch) {
        throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Kata sandi saat ini tidak sesuai');
      }

      const nextHash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
      await userRepository.updatePasswordHash(userId, nextHash);

      if (auditRepository) {
        try {
          await auditRepository.logAction({
            actorId: user.id,
            actorRole: user.role,
            action: 'CHANGE_PASSWORD',
            targetType: 'USER',
            targetId: user.id,
            summary: `Pengguna ${user.name} (${user.email}) memperbarui kata sandi akunnya`,
          });
        } catch {
          // Audit logging must never break a completed password update
        }
      }

      return { updated: true };
    },
  };
}
