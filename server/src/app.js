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
import { PUBLIC_LISTING_FILTER } from './constants.js';
import { injectSeo, listingJsonLd } from './utils/seo.js';
import { findGuideMeta } from './utils/guideMeta.js';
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

// Serve the production client build when available (npm run build && npm start).
if (fs.existsSync(env.clientDist)) {
  const indexPath = path.join(env.clientDist, 'index.html');

  app.use(express.static(env.clientDist, { index: false }));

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
          ads: adsEnabledForRequest(req),
        })
      );
    } catch (error) {
      next(error);
    }
  });
}

app.use(notFound);
app.use(errorHandler);
