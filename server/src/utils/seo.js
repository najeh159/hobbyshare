import { env } from '../config/env.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function absoluteUrl(path = '') {
  if (!path) return env.appUrl;
  if (/^https?:\/\//i.test(path)) return path;
  return `${env.appUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Rewrites the SPA shell so crawlers and link previews see per-page metadata.
 * The client still hydrates normally; only the <head> is enriched.
 */
export function injectSeo(
  html,
  { title, description, url, image, type = 'website', jsonLd, noindex = false, lang, dir, ads = false }
) {
  const safeTitle = escapeHtml(title || 'HobbyShare');
  const safeDescription = escapeHtml(
    description ||
      'كرّي حوايج الهواية من ناس قريبين ليك في تونس — سكيت، كاميرات، ڨيتارات وأكثر.'
  );
  const canonical = escapeHtml(url || env.appUrl);
  const safeImage = image ? escapeHtml(absoluteUrl(image)) : '';

  let output = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDescription}" />`
    );

  if (lang || dir) {
    const htmlTag = `<html${lang ? ` lang="${escapeHtml(lang)}"` : ''}${
      dir ? ` dir="${escapeHtml(dir)}"` : ''
    }>`;
    output = output.replace(/<html[^>]*>/i, htmlTag);
  }

  const tags = [
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:site_name" content="HobbyShare" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDescription}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta name="twitter:card" content="${safeImage ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDescription}" />`,
  ];
  if (safeImage) {
    tags.push(`<meta property="og:image" content="${safeImage}" />`);
    tags.push(`<meta name="twitter:image" content="${safeImage}" />`);
  }
  if (ads && env.adsenseClient) {
    // Tunisia-only monetisation: non-Tunisian visitors never load AdSense JS.
    tags.push('<meta name="hs-ads" content="enabled" />');
    tags.push(
      `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(env.adsenseClient)}" crossorigin="anonymous" data-hs-adsense="true"></script>`
    );
  }
  if (noindex) tags.push('<meta name="robots" content="noindex,nofollow" />');
  if (jsonLd) {
    tags.push(
      `<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('</', '<\\/')}</script>`
    );
  }

  output = output.replace('</head>', `${tags.join('\n    ')}\n  </head>`);
  return output;
}

export function listingJsonLd(listing) {
  const url = absoluteUrl(`/item/${listing._id}`);
  const image = listing.images?.length ? [absoluteUrl(listing.images[0])] : undefined;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: listing.title,
        description: listing.description,
        category: listing.category,
        image,
        url,
        offers: {
          '@type': 'Offer',
          price: listing.dailyPrice,
          priceCurrency: listing.currency,
          availability: 'https://schema.org/InStock',
          url,
          ...(listing.availability?.to
            ? { priceValidUntil: new Date(listing.availability.to).toISOString().slice(0, 10) }
            : {}),
        },
        ...(listing.location?.city
          ? {
              areaServed: {
                '@type': 'Place',
                name: `${listing.location.city}, ${listing.location.country}`,
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: env.appUrl },
          { '@type': 'ListItem', position: 2, name: 'استكشف', item: absoluteUrl('/explore') },
          { '@type': 'ListItem', position: 3, name: listing.title, item: url },
        ],
      },
    ],
  };
}
