import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AUTH_COOKIE, env } from '../config/env.js';
import { User } from '../models/index.js';
import { findCountry } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeSelf } from '../utils/serialize.js';
import { normalizePhone } from '../utils/phone.js';
import { createNotification } from '../utils/notify.js';

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}

function startSession(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie(AUTH_COOKIE, token, cookieOptions());
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, location, phone } = req.body;

  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', [
      { path: 'email', message: 'An account with this email already exists.' },
    ]);
  }

  const country = findCountry(location.countryCode);
  if (!country) throw new ApiError(400, 'Choose a supported country.');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    phone: phone ? normalizePhone(phone) : '',
    location: {
      city: location.city,
      country: country.name,
      countryCode: country.code,
    },
    preferredCurrency: country.currency,
  });

  startSession(res, user);
  await createNotification({
    userId: user._id,
    type: 'system',
    title: 'Welcome to HobbyShare',
    body: 'Save the gear you love, message owners and keep every request in one dashboard.',
    link: '/explore',
  });
  res.status(201).json({ user: serializeSelf(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'Email or password is incorrect.');

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new ApiError(401, 'Email or password is incorrect.');

  startSession(res, user);
  res.json({ user: serializeSelf(user) });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
  });
  res.json({ message: 'Logged out.' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: serializeSelf(req.user) });
});
