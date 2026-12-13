import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import seoRoutes from './routes/seo.routes.js';
import { Listing } from './models/index.js';
import { injectSeo, listingJsonLd } from './utils/seo.js';
import { findGuideMeta } from './utils/guideMeta.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { ApiError } from './utils/ApiError.js';

export const app = express();

// Do not advertise the framework in response headers.
app.disable('x-powered-by');

app.set('trust proxy', 1);

app.use(
  helmet({
    // The marketing site loads fonts and demo photography from remote CDNs.
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // Send the origin on cross-site requests. Map tile providers require a
    // referer to identify the app, and `no-referrer` got our tiles blocked.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
if (!env.isProd) app.use(morgan('dev'));

// Reject cross-site state-changing requests. SameSite=Lax already protects the
// auth cookie; this is defence in depth against forged form posts.
app.use('/api', (req, res, next) => {
  // The API is for the app, not for search engines. robots.txt says so too, but
  // this header follows the JSON when it is fetched or embedded elsewhere.
  res.set('X-Robots-Tag', 'noindex, nofollow');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  if (origin === env.clientOrigin) return next();
  try {
    if (new URL(origin).host === req.headers.host) return next();
  } catch {
    // Malformed origin falls through to the rejection below.
  }
  return next(new ApiError(403, 'This request was blocked for security reasons.'));
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  message: { message: 'Too many changes at once. Please slow down and try again.' },
});

app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));
app.use(seoRoutes);
app.use('/api', writeLimiter, routes);
app.use('/api', (req, res, next) => next(new ApiError(404, 'API route not found.')));

const PAGE_META = {
  '/': {
    title: 'HobbyShare — Rent hobby gear from people nearby',
    description:
      'Rent skateboards, cameras, guitars, camping gear and more from people nearby. Your next hobby starts here.',
  },
  '/explore': {
    title: 'Explore rental gear · HobbyShare',
    description:
      'Search thousands of hobby items by category, city, price and availability. Rent gear from trusted people across Europe.',
  },
  '/guides': {
    title: 'Rental guides · HobbyShare',
    description:
      'Practical guides to renting, sharing and looking after hobby gear.',
  },
  '/terms': {
    title: 'Terms of service · HobbyShare',
    description: 'The rules for renting and listing gear on HobbyShare.',
  },
  '/privacy': {
    title: 'Privacy policy · HobbyShare',
    description: 'How HobbyShare collects, uses and protects your personal data.',
  },
  '/cookies': {
    title: 'Cookie policy · HobbyShare',
    description: 'The cookies and similar technologies used by HobbyShare.',
  },
  '/login': {
    title: 'Log in · HobbyShare',
    description: 'Log in to manage your listings, rental requests and dates.',
    noindex: true,
  },
  '/signup': {
    title: 'Join HobbyShare free',
    description: 'Create a free HobbyShare account to rent gear or earn from your own equipment.',
    noindex: true,
  },
  '/forgot-password': {
    title: 'Reset your password · HobbyShare',
    description: 'Request a password reset link for your HobbyShare account.',
    noindex: true,
  },
  '/reset-password': {
    title: 'Choose a new password · HobbyShare',
    description: 'Set a new password for your HobbyShare account.',
    noindex: true,
  },
  '/verify-email': {
    title: 'Verify your email · HobbyShare',
    description: 'Confirm your email address to finish setting up HobbyShare.',
    noindex: true,
  },
  '/dashboard': { title: 'Dashboard · HobbyShare', noindex: true },
  '/notifications': { title: 'Notifications · HobbyShare', noindex: true },
  '/admin': { title: 'Admin console · HobbyShare', noindex: true },
  '/create-listing': { title: 'List your gear · HobbyShare', noindex: true },
};

// Serve the production client build when available (npm run build && npm start).
if (fs.existsSync(env.clientDist)) {
  const indexPath = path.join(env.clientDist, 'index.html');

  app.use(express.static(env.clientDist, { index: false }));

  // Listing pages get real server-rendered title, description, Open Graph and
  // JSON-LD so search engines and chat previews do not see an empty SPA shell.
  app.get('/item/:id', async (req, res, next) => {
    try {
      if (!req.params.id || !/^[a-f0-9]{24}$/i.test(req.params.id)) return next();
      const listing = await Listing.findOne({
        _id: req.params.id,
        status: 'active',
        hidden: { $ne: true },
      }).lean();
      if (!listing) return next();

      const html = fs.readFileSync(indexPath, 'utf8');
      const description = String(listing.description || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);
      res.type('html').send(
        injectSeo(html, {
          title: `${listing.title} · HobbyShare`,
          description: `${description} Rent from ${listing.location?.city || 'a local owner'} for ${listing.currency} ${listing.dailyPrice}/day.`,
          url: `${env.appUrl}/item/${listing._id}`,
          image: listing.images?.[0] || '',
          type: 'product',
          jsonLd: listingJsonLd(listing),
        })
      );
    } catch (error) {
      next(error);
    }
  });

  app.get('*', (req, res, next) => {
    try {
      const guide = req.path.startsWith('/guides/')
        ? findGuideMeta(req.path.slice('/guides/'.length).replace(/\/$/, ''))
        : null;
      const meta = guide
        ? {
            title: `${guide.title} · HobbyShare`,
            description: guide.description,
          }
        : PAGE_META[req.path] || { title: 'HobbyShare', noindex: true };
      const html = fs.readFileSync(indexPath, 'utf8');
      res.type('html').send(
        injectSeo(html, {
          ...meta,
          url: `${env.appUrl}${req.path === '/' ? '' : req.path}`,
        })
      );
    } catch (error) {
      next(error);
    }
  });
}

app.use(notFound);
app.use(errorHandler);
