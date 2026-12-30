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
import { CATEGORIES, PUBLIC_LISTING_FILTER, categoryLabel } from './constants.js';
import {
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
  return next(new ApiError(403, 'الطلب هذا تحبس لأسباب أمنية.'));
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  message: { message: 'برشة تبديلات في وقت واحد. استنّى شوية وعاود.' },
});

app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));
app.use(seoRoutes);
app.use('/api', writeLimiter, routes);
app.use('/api', (req, res, next) => next(new ApiError(404, 'طريق API هذا ما موجودش.')));

const PAGE_META = {
  '/': {
    title: 'HobbyShare تونس — كرّي هوايتك من عند ناس قريبين',
    description:
      'كرّي كاميرا، بسكليت، ڨيتار، خيمة وأكثر من عند ناس في جربة ومدنين. الدفع كاش وقت التسليم، والسعر بالدينار التونسي.',
  },
  '/explore': {
    title: 'استكشف حوايج الكراء · HobbyShare',
    description:
      'قلّب على حوايج الهوايات للكراء حسب النوع، المدينة، السعر والتواريخ. أسعار بالدينار التونسي وتسليم مباشر بين الناس في تونس.',
  },
  '/guides': {
    title: 'أدلة الكراء · HobbyShare',
    description: 'أدلة عملية للكراء، المشاركة والعناية بحوايج الهواية.',
  },
  '/about': {
    title: 'عن HobbyShare — منصّة كراء حوايج الهوايات في تونس',
    description:
      'HobbyShare مشروع فردي من جربة لتأجير حوايج الهوايات بين الناس في تونس، بالدينار التونسي وبلا معالجة دفع.',
  },
  '/safety': {
    title: 'الأمان والثقة · HobbyShare',
    description:
      'نصائح عملية للتسليم، الدفع كاش، الضمانة، الإرجاع والبلاغات باش الكراء يمشي مليح للطرفين.',
  },
  '/help': {
    title: 'المساعدة والأسئلة الشائعة · HobbyShare',
    description:
      'أجوبة على أسئلة الحساب، الإعلانات، الطلبات، الدفع كاش، الضمانة، الإلغاء والتواصل مع HobbyShare.',
  },
  '/terms': {
    title: 'Conditions d’utilisation · HobbyShare',
    description: 'Règles de location et de publication des annonces sur HobbyShare.',
    lang: 'fr',
    dir: 'ltr',
  },
  '/privacy': {
    title: 'Politique de confidentialité · HobbyShare',
    description:
      'Comment HobbyShare collecte, utilise et protège vos données personnelles.',
    lang: 'fr',
    dir: 'ltr',
  },
  '/cookies': {
    title: 'Politique de cookies · HobbyShare',
    description: 'Cookies et technologies similaires utilisés par HobbyShare.',
    lang: 'fr',
    dir: 'ltr',
  },
  '/login': {
    title: 'سجّل دخول · HobbyShare',
    description: 'سجّل دخول باش تدبّر إعلاناتك، طلبات الكراء والتواريخ.',
    noindex: true,
  },
  '/signup': {
    title: 'انضم لـ HobbyShare بالمجان',
    description: 'اعمل حساب HobbyShare مجاني باش تكرّي حوايج ولا تربح من تجهيزاتك.',
    noindex: true,
  },
  '/forgot-password': {
    title: 'رجّع كلمة السر · HobbyShare',
    description: 'اطلب رابط تجديد كلمة السر لحسابك في HobbyShare.',
    noindex: true,
  },
  '/reset-password': {
    title: 'اختار كلمة سر جديدة · HobbyShare',
    description: 'حدّد كلمة سر جديدة لحسابك في HobbyShare.',
    noindex: true,
  },
  '/verify-email': {
    title: 'أكّد إيميلك · HobbyShare',
    description: 'أكّد عنوان إيميلك باش تكمّل تجهيز HobbyShare.',
    noindex: true,
  },
  '/dashboard': { title: 'اللوحة · HobbyShare', noindex: true },
  '/notifications': { title: 'الإشعارات · HobbyShare', noindex: true },
  '/admin': { title: 'لوحة الإدارة · HobbyShare', noindex: true },
  '/create-listing': { title: 'سجّل حوايجك · HobbyShare', noindex: true },
};

const KNOWN_APP_PATHS = new Set([
  '/',
  '/explore',
  '/guides',
  '/about',
  '/safety',
  '/help',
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
    title = `كراء ${label}${city ? ` في ${city}` : ' في تونس'} · HobbyShare`;
    description = `إعلانات كراء ${label}${city ? ` في ${city}` : ' في تونس'}. قارن الأسعار بالدينار التونسي والتواريخ وأصحاب الحوايج على HobbyShare.`;
  } else if (city) {
    title = `كراء حوايج في ${city} · HobbyShare`;
    description = `إعلانات كراء حوايج الهوايات في ${city} بالدينار التونسي — تسليم مباشر بين الناس على HobbyShare.`;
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
      breadcrumb: [{ name: 'استكشاف', url: `${env.appUrl}/explore` }],
    }),
  };
}

// Serve the production client build when available (npm run build && npm start).
if (fs.existsSync(env.clientDist)) {
  const indexPath = path.join(env.clientDist, 'index.html');

  app.use(
    express.static(env.clientDist, {
      index: false,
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
      const html = fs.readFileSync(indexPath, 'utf8');
      const ads = adsEnabledForRequest(req);
      if (!req.params.id || !/^[a-f0-9]{24}$/i.test(req.params.id)) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'الإعلان هذا ما لقيناهش · HobbyShare',
            description: 'الإعلان اللي تلوّج عليه ما موجودش ولا تحيّد من HobbyShare.',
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
            title: 'الإعلان هذا ما لقيناهش · HobbyShare',
            description: 'الإعلان اللي تلوّج عليه ما موجودش ولا تحيّد من HobbyShare.',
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
      res.type('html').send(
        injectSeo(html, {
          title: `${listing.title} · HobbyShare`,
          description: `${description} كرّي من ${listing.location?.city || 'صاحب حاجة محلي'} بـ ${listing.dailyPrice} د.ت في النهار.`,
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
      const html = fs.readFileSync(indexPath, 'utf8');
      const ads = adsEnabledForRequest(req);
      const guide = pathname.startsWith('/guides/')
        ? findGuideMeta(pathname.slice('/guides/'.length))
        : null;

      if (pathname.startsWith('/guides/') && !guide) {
        res.status(404).type('html').send(
          injectSeo(html, {
            title: 'الدليل هذا ما لقيناهش · HobbyShare',
            description: 'الدليل اللي تلوّج عليه ما موجودش. شوف كل أدلّة الكراء على HobbyShare.',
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
            title: 'الصفحة ما لقيناهاش · HobbyShare',
            description: 'الصفحة اللي تلوّج عليها ما موجودش. ارجع للرئيسية ولا قلّب على حوايج للكراء.',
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
            breadcrumb: [{ name: 'أدلة الكراء', url }],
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
