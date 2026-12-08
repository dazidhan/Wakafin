import { AppError } from '../utils/response.js';

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN_ROLE', 'Anda tidak memiliki hak akses untuk fitur ini.')
      );
    }

    return next();
  };
}
