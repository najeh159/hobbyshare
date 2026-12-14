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
      title: 'أكّد إيميلك',
      intro:
        'أكّد إيميلك باش تكمّل تجهيز HobbyShare. الإيميل المؤكّد يفتحلك شارة الثقة في بروفايلك وإعلاناتك.',
      actionLabel: 'أكّد إيميلي',
      actionUrl: url,
      expiryText: 'الرابط هذا ينتهي في 24 ساعة. تنجم تطلب واحد جديد من لوحتك.',
      footnote: 'وصلك هذا حيت حد عمل حساب HobbyShare بالإيميل هذا.',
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
    throw new ApiError(409, 'فمّا حساب بالإيميل هذا للتوّ.', [
      { path: 'email', message: 'فمّا حساب بالإيميل هذا للتوّ.' },
    ]);
  }

  const country = findCountry(location.countryCode);
  if (!country) throw new ApiError(400, 'اختار بلد مدعوم.');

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
    title: 'مرحبا بيك في HobbyShare',
    body: 'سجّل الحوايج اللي تحبهم، كلّم أصحاب الحوايج وخلّي كل طلب في لوحة وحدة.',
    link: '/explore',
  });
  const verificationSent = await sendVerificationEmail(user);
  res.status(201).json({ user: serializeSelf(user), verificationSent });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'الإيميل ولا كلمة السر غالطين.');

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new ApiError(401, 'الإيميل ولا كلمة السر غالطين.');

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
  res.json({ message: 'خرجت من حسابك.' });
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
      'رابط التأكيد هذا ما صحيحش ولا فات وقته. اطلب واحد جديد من لوحتك.'
    );
  }

  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  res.json({
    message: 'إيميلك تأكّد. مرحبا بيك.',
    user: req.user && String(req.user._id) === String(user._id) ? serializeSelf(user) : null,
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerified) {
    return res.json({ message: 'إيميلك مؤكّد للتوّ.', alreadyVerified: true });
  }
  const sent = await sendVerificationEmail(req.user);
  if (!sent) {
    throw new ApiError(502, 'ما نجّمناش نبعثو إيميل التأكيد. عاود جرّب من بعد.');
  }
  res.json({ message: 'إيميل التأكيد تبعث. شوف صندوقك.' });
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
        title: 'رجّع كلمة سر HobbyShare',
        intro:
          'استعمل الزر هذا باش تختار كلمة سر جديدة. كلمة السر الحالية تبقى خدّامة حتى تبدّلها.',
        actionLabel: 'اختار كلمة سر جديدة',
        actionUrl: url,
        expiryText: 'الرابط هذا ينتهي في ساعة ويتستعمل مرة وحدة برك.',
        footnote:
          'وصلك هذا حيت تطلب تجديد كلمة السر لحسابك في HobbyShare.',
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
    message: 'إذا فمّا حساب بالإيميل هذا، رابط التجديد في الطريق.',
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
      'رابط تجديد كلمة السر هذا ما صحيحش ولا فات وقته. اطلب واحد جديد.'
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

  res.json({ message: 'كلمة السر تبدّلت. تنجم تدخل بكلمة السر الجديدة.' });
});
