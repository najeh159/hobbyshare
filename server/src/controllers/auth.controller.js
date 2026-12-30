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
import { renderActionEmail } from '../utils/emailTemplates.js';
import { sendEmail } from '../utils/mailer.js';
import { createOneTimeToken, hashToken } from '../utils/tokens.js';

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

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

function verificationUrl(token) {
  return `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`;
}

function resetUrl(token) {
  return `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
}

/**
 * Creates a fresh verification token and asks the mailer to deliver it.
 * Never throws: signing up must succeed even when email is misconfigured.
 */
async function sendVerificationEmail(user) {
  if (!user || user.emailVerified) return false;
  try {
    const { token, hash } = createOneTimeToken();
    user.emailVerificationTokenHash = hash;
    user.emailVerificationExpiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
    await user.save();

    const url = verificationUrl(token);
    if (!env.isProd) console.log(`[auth] verification link for ${user.email}: ${url}`);

    const rendered = renderActionEmail({
      recipientName: user.name,
      title: 'Verify Your Email',
      intro:
        'Verify your email to complete setting up HobbyShare. A verified email unlocks the trust badge on your profile and listings.',
      actionLabel: 'Verify My Email',
      actionUrl: url,
      expiryText: 'This link expires in 24 hours. You can request a new one from your dashboard.',
      footnote: 'You received this because someone created a HobbyShare account with this email.',
    });
    await sendEmail({
      to: user.email,
      userId: user._id,
      type: 'verification',
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });
    return true;
  } catch (error) {
    console.error('[auth] Could not send verification email:', error.message);
    return false;
  }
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
  if (!country) throw new ApiError(400, 'Please select a supported country.');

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
    body: 'Save your favorite items, chat with sellers, and manage all your requests in one place.',
    link: '/explore',
  });
  const verificationSent = await sendVerificationEmail(user);
  res.status(201).json({ user: serializeSelf(user), verificationSent });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'Invalid email or password.');

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new ApiError(401, 'Invalid email or password.');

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
  res.json({ message: 'You have been logged out.' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: serializeSelf(req.user) });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const hash = hashToken(req.body.token);
  const user = await User.findOne({
    emailVerificationTokenHash: hash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new ApiError(
      400,
      'This verification link is invalid or has expired. Please request a new one from your dashboard.'
    );
  }

  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  res.json({
    message: 'Your email has been verified. Welcome!',
    user: req.user && String(req.user._id) === String(user._id) ? serializeSelf(user) : null,
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerified) {
    return res.json({ message: 'Your email is already verified.', alreadyVerified: true });
  }
  const sent = await sendVerificationEmail(req.user);
  if (!sent) {
    throw new ApiError(502, 'We could not send the verification email. Please try again later.');
  }
  res.json({ message: 'Verification email sent. Please check your inbox.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase();
  const user = await User.findOne({ email });

  // Always answer the same way so this endpoint cannot be used to discover accounts.
  if (user) {
    try {
      const { token, hash } = createOneTimeToken();
      user.passwordResetTokenHash = hash;
      user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
      await user.save();

      const url = resetUrl(token);
      if (!env.isProd) console.log(`[auth] password reset link for ${user.email}: ${url}`);

      const rendered = renderActionEmail({
        recipientName: user.name,
        title: 'Reset Your HobbyShare Password',
        intro:
          'Use the button below to choose a new password. Your current password will still work until you change it.',
        actionLabel: 'Choose a New Password',
        actionUrl: url,
        expiryText: 'This link expires in 1 hour and can only be used once.',
        footnote:
          'You received this because you requested a password reset for your HobbyShare account.',
      });
      await sendEmail({
        to: user.email,
        userId: user._id,
        type: 'password_reset',
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      });
    } catch (error) {
      console.error('[auth] Could not send password reset email:', error.message);
    }
  }

  res.json({
    message: 'If an account exists with this email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hash = hashToken(req.body.token);
  const user = await User.findOne({
    passwordResetTokenHash: hash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordHash');

  if (!user) {
    throw new ApiError(
      400,
      'This password reset link is invalid or has expired. Please request a new one.'
    );
  }

  user.passwordHash = await bcrypt.hash(req.body.password, 10);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.sessionValidAfter = new Date();
  // Receiving the link proves control of the address.
  if (!user.emailVerified) {
    user.emailVerified = true;
    user.emailVerifiedAt = new Date();
  }
  await user.save();

  res.json({ message: 'Your password has been reset. You can now log in with your new password.' });
});
