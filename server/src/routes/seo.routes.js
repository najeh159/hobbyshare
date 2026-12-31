import { Router } from 'express';
import { Listing } from '../models/index.js';
import { env } from '../config/env.js';
import { CATEGORIES, PUBLIC_LISTING_FILTER } from '../constants.js';
import { GUIDE_META } from '../utils/guideMeta.js';

const router = Router();

const CONTENT_UPDATED = '2026-12-31';

const STATIC_PATHS = [
  ['/', '1.0', 'weekly'],
  ['/explore', '0.9', 'daily'],
  ['/guides', '0.6', 'monthly'],
  ['/about', '0.5', 'monthly'],
  ['/safety', '0.5', 'monthly'],
  ['/help', '0.5', 'monthly'],
  ['/contact', '0.5', 'monthly'],
  ['/terms', '0.2', 'yearly'],
  ['/privacy', '0.2', 'yearly'],
  ['/cookies', '0.2', 'yearly'],
];

function xmlEscape(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

router.get('/robots.txt', (req, res) => {
  res
    .type('text/plain')
    .send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /dashboard',
        'Disallow: /admin',
        'Disallow: /notifications',
        'Disallow: /create-listing',
        'Disallow: /listings/',
        'Disallow: /login',
        'Disallow: /signup',
        'Disallow: /forgot-password',
        'Disallow: /reset-password',
        'Disallow: /verify-email',
        'Disallow: /profile/',
        'Disallow: /api/',
        '',
        `Sitemap: ${env.appUrl}/sitemap.xml`,
        '',
      ].join('\n')
    );
});

router.get('/sitemap.xml', async (req, res) => {
  let listings = [];
  try {
    listings = await Listing.find(PUBLIC_LISTING_FILTER)
      .select('_id updatedAt createdAt')
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();
  } catch (error) {
    console.error('[seo] Could not build sitemap:', error.message);
  }

  const urls = [
    ...STATIC_PATHS.map(([path, priority, changefreq]) => ({
      loc: `${env.appUrl}${path}`,
      changefreq,
      priority,
      lastmod: CONTENT_UPDATED,
    })),
    ...CATEGORIES.map((category) => ({
      loc: `${env.appUrl}/explore?category=${encodeURIComponent(category)}`,
      changefreq: 'weekly',
      priority: '0.7',
      lastmod: CONTENT_UPDATED,
    })),
    ...GUIDE_META.map((guide) => ({
      loc: `${env.appUrl}/guides/${guide.slug}`,
      changefreq: 'monthly',
      priority: '0.6',
      lastmod: guide.updated || CONTENT_UPDATED,
    })),
    ...listings.map((listing) => ({
      loc: `${env.appUrl}/item/${listing._id}`,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: new Date(listing.updatedAt || listing.createdAt || Date.now())
        .toISOString()
        .slice(0, 10),
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${xmlEscape(url.loc)}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.set('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(body);
});

export default router;
