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
import { CATEGORIES, COUNTRIES, PUBLIC_LISTING_FILTER, categoryLabel } from './constants.js';
import {
  escapeHtml,
  injectSeo,
  listingJsonLd,
  websiteJsonLd,
  guideJsonLd,
  collectionJsonLd,
} from './utils/seo.js';
import { GUIDE_META, findGuideMeta } from './utils/guideMeta.js';
import { adsEnabledForRequest } from './utils/adCountry.js';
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
  return next(new ApiError(403, 'This request is blocked for security reasons.'));
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  message: { message: 'Too many changes at once. Please wait a moment and try again.' },
});

app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));
app.use(seoRoutes);
app.use('/api', writeLimiter, routes);
app.use('/api', (req, res, next) => next(new ApiError(404, 'This API route does not exist.')));

const PAGE_META = {
  '/': {
    title: 'HobbyShare — Rent Your Hobby Nearby',
    description:
      'Rent cameras, bicycles, guitars, camping gear, and more from people nearby across supported European countries. Prices are listed in euros.',
  },
  '/explore': {
    title: 'Explore Rental Items · HobbyShare',
    description:
      'Browse hobby rental items by type, city, price, and dates across supported European countries. Prices are listed in euros.',
  },
  '/guides': {
    title: 'Rental Guides · HobbyShare',
    description: 'Practical guides for renting, sharing, and caring for hobby items.',
  },
  '/about': {
    title: 'About HobbyShare — Hobby Rental Platform',
    description:
      'HobbyShare is a marketplace for renting hobby items between people in supported European countries. Listings are priced in euros, and the platform does not process payments.',
  },
  '/safety': {
    title: 'Safety and Trust · HobbyShare',
    description:
      'Practical tips for delivery, cash payment, guarantees, returns, and reports to ensure smooth rentals for both parties.',
  },
  '/help': {
    title: 'Help and FAQs · HobbyShare',
    description:
      'Answers to questions about accounts, listings, orders, cash payment, guarantees, cancellations, and contacting HobbyShare.',
  },
  '/contact': {
    title: 'Contact HobbyShare - Get in Touch',
    description:
      'Contact HobbyShare by email for help with your account, listings, rentals, moderation appeals, or privacy requests.',
  },
  '/terms': {
    title: 'Terms of Use · HobbyShare',
    description: 'Rules for renting and posting listings on HobbyShare.',
    lang: 'en',
    dir: 'ltr',
  },
  '/privacy': {
    title: 'Privacy Policy · HobbyShare',
    description:
      'How HobbyShare collects, uses, and protects your personal data.',
    lang: 'en',
    dir: 'ltr',
  },
  '/cookies': {
    title: 'Cookie Policy · HobbyShare',
    description: 'Cookies and similar technologies used by HobbyShare.',
    lang: 'en',
    dir: 'ltr',
  },
  '/login': {
    title: 'Login · HobbyShare',
    description: 'Log in to manage your listings, rental requests, and dates.',
    noindex: true,
  },
  '/signup': {
    title: 'Join HobbyShare for Free',
    description: 'Create a free HobbyShare account to rent items or earn from your equipment.',
    noindex: true,
  },
  '/forgot-password': {
    title: 'Reset Password · HobbyShare',
    description: 'Request a password reset link for your HobbyShare account.',
    noindex: true,
  },
  '/reset-password': {
    title: 'Choose a New Password · HobbyShare',
    description: 'Set a new password for your HobbyShare account.',
    noindex: true,
  },
  '/verify-email': {
    title: 'Verify Your Email · HobbyShare',
    description: 'Confirm your email address to complete your HobbyShare setup.',
    noindex: true,
  },
  '/dashboard': { title: 'Dashboard · HobbyShare', noindex: true },
  '/notifications': { title: 'Notifications · HobbyShare', noindex: true },
  '/admin': { title: 'Admin Panel · HobbyShare', noindex: true },
  '/create-listing': { title: 'List Your Items · HobbyShare', noindex: true },
};

const KNOWN_APP_PATHS = new Set([
  '/',
  '/explore',
  '/guides',
  '/about',
  '/safety',
  '/help',
  '/contact',
  '/terms',
  '/privacy',
  '/cookies',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/dashboard',
  '/notifications',
  '/admin',
  '/create-listing',
]);

function isKnownAppPath(pathname) {
  if (KNOWN_APP_PATHS.has(pathname)) return true;
  if (/^\/guides\/[a-z0-9-]+$/.test(pathname)) return true;
  if (/^\/profile\/[a-f0-9]{24}$/i.test(pathname)) return true;
  if (/^\/listings\/[a-f0-9]{24}\/edit$/.test(pathname)) return true;
  return false;
}

function singleQueryValue(value) {
  if (Array.isArray(value)) return String(value[0] || '').trim();
  return String(value || '').trim();
}

function exploreMeta(query) {
  const rawCategory = singleQueryValue(query.category);
  const category = CATEGORIES.includes(rawCategory) ? rawCategory : '';
  const city = singleQueryValue(query.city).slice(0, 60);
  const page = Math.max(1, Number(singleQueryValue(query.page)) || 1);
  const canonicalParts = [];
  if (category) canonicalParts.push(`category=${encodeURIComponent(category)}`);
  if (city) canonicalParts.push(`city=${encodeURIComponent(city)}`);
  if (page > 1) canonicalParts.push(`page=${page}`);
  const url = `${env.appUrl}/explore${canonicalParts.length ? `?${canonicalParts.join('&')}` : ''}`;

  let title;
  let description;
  if (category) {
    const label = categoryLabel(category);
    title = `Rent ${label}${city ? ` in ${city}` : ' across Europe'} · HobbyShare`;
    description = `Listings for renting ${label}${city ? ` in ${city}` : ' across Europe'}. Compare euro prices, dates, and item owners on HobbyShare.`;
  } else if (city) {
    title = `Rent Items in ${city} · HobbyShare`;
    description = `Listings for renting hobby items in ${city}, priced in euros and arranged directly between members on HobbyShare.`;
  } else {
    title = PAGE_META['/explore'].title;
    description = PAGE_META['/explore'].description;
  }

  return {
    title,
    description,
    url,
    preloadAdSense: true,
    jsonLd: collectionJsonLd({
      title,
      description,
      url,
      breadcrumb: [{ name: 'Explore', url: `${env.appUrl}/explore` }],
    }),
  };
}

// Serve the production client build when available (npm run build && npm start).
if (fs.existsSync(env.clientDist)) {
  const indexPath = path.join(env.clientDist, 'index.html');
  const shellPath = path.join(env.clientDist, '.prerender-shell.html');

  // The build prerenders every public page to real HTML. Serve that markup so
  // crawlers and checker tools that do not run JavaScript see actual content;
  // the React bundle still boots normally in browsers. Requests for unknown
  // routes fall back to the empty shell template.
  const readShell = () =>
    fs.readFileSync(fs.existsSync(shellPath) ? shellPath : indexPath, 'utf8');
  const readPageHtml = (pathname) => {
    if (pathname === '/') return fs.readFileSync(indexPath, 'utf8');
    const candidate = path.join(
      env.clientDist,
      ...pathname.split('/').filter(Boolean),
      'index.html'
    );
    return fs.existsSync(candidate) ? fs.readFileSync(candidate, 'utf8') : readShell();
  };

  const listingPrerenderHtml = (listing) => {
    const e = escapeHtml;
    const countryName =
      COUNTRIES.find((c) => c.code === listing.location?.countryCode)?.name ||
      listing.location?.countryCode ||
      '';
    const where = [listing.location?.city, countryName].filter(Boolean).join(', ');
    const paragraphs = String(listing.description || '')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${e(p)}</p>`)
      .join('');
    const images = (listing.images || [])
      .map((url) => `<img src="${e(url)}" alt="${e(listing.title)}" loading="lazy" style="max-width:100%;height:auto" />`)
      .join('');
    const category = encodeURIComponent(listing.category || '');
    return (
      `<main><article>` +
      `<h1>${e(listing.title)}</h1>` +
      `<p><strong>${e(listing.dailyPrice)} ${e(listing.currency || 'EUR')} per day</strong>` +
      `${where ? ` · ${e(where)}` : ''}` +
      `${listing.condition ? ` · Condition: ${e(listing.condition)}` : ''}</p>` +
      `<p>Category: <a href="/explore?category=${category}">${e(categoryLabel(listing.category) || listing.category || '')}</a></p>` +
      paragraphs +
      images +
      `<h2>How renting on HobbyShare works</h2>` +
      `<p>HobbyShare connects people who own hobby gear with people who want to rent it for a day, a weekend, or a whole season. Browse the listing, choose your dates, and send a rental request. The owner accepts or declines, and accepted dates are reserved for you. Payment is arranged directly between you and the owner — usually cash at handover — and HobbyShare never processes payments or holds deposits.</p>` +
      `<p>Before the rental starts, agree on the handover place, time, deposit, condition checks, and return date in the HobbyShare chat so both sides have a written record. Inspect the item together when you pick it up, and return it in the same condition. Reviews can only be left after a completed rental.</p>` +
      `<p>Useful links: <a href="/explore">Explore rental items</a> · <a href="/guides">Rental guides</a> · <a href="/about">About HobbyShare</a> · <a href="/safety">Safety and trust</a> · <a href="/help">Help and FAQs</a> · <a href="/contact">Contact us</a> · <a href="/terms">Terms of Service</a> · <a href="/privacy">Privacy Policy</a></p>` +
      `</article></main>`
    );
  };

  app.use(
    express.static(env.clientDist, {
      index: false,
      // Prerendered pages are served by the catch-all handler below (which adds
      // per-request SEO/ad tags); never redirect /about -> /about/ here.
      redirect: false,
      setHeaders(res, filePath) {
        if (/[\\/]assets[\\/]/.test(filePath)) {
          // Vite emits content-hashed filenames, so these can be cached for a year.
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (filePath.endsWith('sw.js') || filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        }
      },
    })
  );

  // Listing pages get real server-rendered title, description, Open Graph and
  // JSON-LD so search engines and chat previews do not see an empty SPA shell.
  app.get('/item/:id', async (req, res, next) => {
    try {
      const html = readShell();
      const ads = adsEnabledForRequest(req);
      if (!req.params.id || !/^[a-f0-9]{24}$/i.test(req.params.id)) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'Listing Not Found · HobbyShare',
            description: 'The listing you are looking for does not exist or has been removed from HobbyShare.',
            url: `${env.appUrl}/item/${req.params.id}`,
            noindex: true,
            ads,
          })
        );
        return;
      }
      const listing = await Listing.findOne({
        ...PUBLIC_LISTING_FILTER,
        _id: req.params.id,
      }).lean();
      if (!listing) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'Listing Not Found · HobbyShare',
            description: 'The listing you are looking for does not exist or has been removed from HobbyShare.',
            url: `${env.appUrl}/item/${req.params.id}`,
            noindex: true,
            ads,
          })
        );
        return;
      }

      const description = String(listing.description || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);
      const pageHtml = html.replace(
        '<div id="root"></div>',
        `<div id="root">${listingPrerenderHtml(listing)}</div>`
      );
      res.type('html').send(
        injectSeo(pageHtml, {
          title: `${listing.title} · HobbyShare`,
          description: `${description} Rent from ${listing.location?.city || 'a local'} at ${listing.dailyPrice} ${listing.currency || 'EUR'} per day.`,
          url: `${env.appUrl}/item/${listing._id}`,
          image: listing.images?.[0] || '',
          type: 'product',
          jsonLd: listingJsonLd(listing),
          ads,
          preloadAdSense: true,
        })
      );
    } catch (error) {
      next(error);
    }
  });

  app.get('*', (req, res, next) => {
    try {
      const pathname = req.path.replace(/\/+$/, '') || '/';
      const html = readPageHtml(pathname);
      const ads = adsEnabledForRequest(req);
      const guide = pathname.startsWith('/guides/')
        ? findGuideMeta(pathname.slice('/guides/'.length))
        : null;

      if (pathname.startsWith('/guides/') && !guide) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'Guide Not Found · HobbyShare',
            description: 'The guide you are looking for does not exist. See all rental guides on HobbyShare.',
            url: `${env.appUrl}${pathname}`,
            noindex: true,
            ads,
          })
        );
        return;
      }

      if (!isKnownAppPath(pathname)) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'Page Not Found · HobbyShare',
            description: 'The page you are looking for does not exist. Return to the homepage or browse rental items.',
            url: `${env.appUrl}${pathname}`,
            noindex: true,
            ads,
          })
        );
        return;
      }

      let meta;
      if (guide) {
        meta = {
          title: `${guide.title} · HobbyShare`,
          description: guide.description,
          url: `${env.appUrl}/guides/${guide.slug}`,
          type: 'article',
          jsonLd: guideJsonLd(guide),
          preloadAdSense: true,
        };
      } else if (pathname === '/explore') {
        meta = exploreMeta(req.query);
      } else if (pathname === '/guides') {
        const base = PAGE_META['/guides'];
        const url = `${env.appUrl}/guides`;
        meta = {
          ...base,
          url,
          preloadAdSense: true,
          jsonLd: collectionJsonLd({
            title: base.title,
            description: base.description,
            url,
            items: GUIDE_META.map((item) => ({
              name: item.title,
              url: `${env.appUrl}/guides/${item.slug}`,
            })),
            breadcrumb: [{ name: 'Rental Guides', url }],
          }),
        };
      } else if (pathname === '/') {
        meta = {
          ...PAGE_META['/'],
          url: env.appUrl,
          jsonLd: websiteJsonLd(),
        };
      } else {
        const base = PAGE_META[pathname] || { title: 'HobbyShare', noindex: true };
        meta = { ...base, url: `${env.appUrl}${pathname}` };
      }

      res.type('html').send(injectSeo(html, { ...meta, ads }));
    } catch (error) {
      next(error);
    }
  });
}

app.use(notFound);
app.use(errorHandler);
