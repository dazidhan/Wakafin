import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';

export async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Silakan masuk terlebih dahulu untuk melanjutkan'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Sesi masuk tidak valid. Silakan masuk kembali'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);

    // Live session revocation & role sync: ensures suspended or demoted users lose access immediately
    if (req.authService?.findAuthUser) {
      const liveUser = await req.authService.findAuthUser(payload.sub);
      if (!liveUser) {
        return next(new AppError(401, 'INVALID_TOKEN', 'Akun pengguna tidak ditemukan'));
      }
      if (liveUser.isActive === false) {
        return next(
          new AppError(
            403,
            'ACCOUNT_SUSPENDED',
            'Akun Anda sedang dinonaktifkan oleh Tim Wakafin. Silakan hubungi layanan resmi kami'
          )
        );
      }
      req.user = {
        id: liveUser.id,
        email: liveUser.email,
        role: liveUser.role,
        name: liveUser.name,
      };
      return next();
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch {
    return next(new AppError(401, 'INVALID_TOKEN', 'Sesi masuk Anda telah berakhir. Silakan masuk kembali'));
  }
}

export async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (req.authService?.findAuthUser) {
      const liveUser = await req.authService.findAuthUser(payload.sub);
      if (liveUser && liveUser.isActive !== false) {
        req.user = {
          id: liveUser.id,
          email: liveUser.email,
          role: liveUser.role,
          name: liveUser.name,
        };
      } else {
        req.user = null;
      }
      return next();
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch {
    req.user = null;
    return next();
  }
}
