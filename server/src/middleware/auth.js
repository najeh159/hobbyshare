import jwt from 'jsonwebtoken';
import { AUTH_COOKIE, env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[AUTH_COOKIE];
  if (cookieToken) return cookieToken;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw new ApiError(401, 'Please log in to continue.');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'This account no longer exists.');

  // Password resets invalidate sessions issued before the change.
  if (
    user.sessionValidAfter &&
    payload.iat &&
    payload.iat * 1000 + 1000 < user.sessionValidAfter.getTime()
  ) {
    throw new ApiError(401, 'Password has been changed. Please log in again.');
  }

  req.user = user;
  next();
});

export function isStaff(user) {
  return user?.role === 'admin' || user?.role === 'owner';
}

export function hasPermission(user, key) {
  if (!user) return false;
  if (user.role === 'owner') return true;
  if (user.role !== 'admin') return false;
  return user.adminPermissions?.[key] !== false;
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Please log in to continue.'));
  if (!isStaff(req.user)) {
    return next(new ApiError(403, 'You do not have permission to access this section.'));
  }
  return next();
}

/** Only the owner account may manage admins or change their permissions. */
export function requireOwner(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Please log in to continue.'));
  if (req.user.role !== 'owner') {
    return next(new ApiError(403, 'Only the owner of HobbyShare can manage admin accounts.'));
  }
  return next();
}

/** Guards a single admin section with a permission key (`reports`, `members`, …). */
export function requirePermission(key) {
  return function permissionGuard(req, res, next) {
    if (!req.user) return next(new ApiError(401, 'Please log in to continue.'));
    if (!hasPermission(req.user, key)) {
      return next(new ApiError(403, 'Your admin account does not have permission to access this section.'));
    }
    return next();
  };
}

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (
      user &&
      !(
        user.sessionValidAfter &&
        payload.iat &&
        payload.iat * 1000 + 1000 < user.sessionValidAfter.getTime()
      )
    ) {
      req.user = user;
    }
  } catch {
    // Ignore invalid tokens for public endpoints.
  }
  next();
});
