import { env } from '../config/env.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&h=630&q=80';

const ITEM_CONDITIONS = {
  New: 'https://schema.org/NewCondition',
  'Like new': 'https://schema.org/UsedCondition',
  Good: 'https://schema.org/UsedCondition',
  Fair: 'https://schema.org/DamagedCondition',
};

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
  {
    title,
    description,
    url,
    image,
    type = 'website',
    jsonLd,
    noindex = false,
    lang,
    dir,
    ads = false,
    preloadAdSense = false,
  }
) {
  const safeTitle = escapeHtml(title || 'HobbyShare');
  const safeDescription = escapeHtml(
    description ||
      'Rent hobby gear from people nearby across supported European countries — skateboards, cameras, guitars, and more.'
  );
  const canonical = escapeHtml(url || env.appUrl);
  const safeImage = escapeHtml(absoluteUrl(image || DEFAULT_OG_IMAGE));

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
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDescription}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    `<meta property="og:image:alt" content="${safeTitle}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDescription}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
    noindex
      ? '<meta name="robots" content="noindex,nofollow" />'
      : '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" />',
  ];
  if (ads && env.adsenseClient) {
    // Advertising eligibility remains governed by the server's separate country policy.
    tags.push('<meta name="hs-ads" content="enabled" />');
    if (preloadAdSense) {
      tags.push(
        `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(env.adsenseClient)}" crossorigin="anonymous" data-hs-adsense="true"></script>`
      );
    }
  }
  if (jsonLd) {
    tags.push(
      `<script id="hs-page-jsonld" type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('</', '<\\/')}</script>`
    );
  }

  output = output.replace('</head>', `${tags.join('\n    ')}\n  </head>`);
  return output;
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${env.appUrl}/#website`,
        name: 'HobbyShare',
        alternateName: 'HobbyShare Europe',
        url: env.appUrl,
        inLanguage: 'en',
        description:
          'A marketplace for renting hobby gear between people across supported European countries, with listing prices in euros.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${env.appUrl}/explore?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${env.appUrl}/#organization`,
        name: 'HobbyShare',
        url: env.appUrl,
        logo: absoluteUrl('/icon-512.png'),
        areaServed: { '@type': 'Place', name: 'Supported European countries' },
        contactPoint: {
          '@type': 'ContactPoint',
          email: 'najehzayoud573@gmail.com',
          contactType: 'customer support',
          availableLanguage: ['en'],
        },
      },
    ],
  };
}

export function collectionJsonLd({ title, description, url, items = [], breadcrumb = [] }) {
  const graph = [
    {
      '@type': 'CollectionPage',
      name: title,
      description,
      url,
      inLanguage: 'en',
      isPartOf: { '@type': 'WebSite', name: 'HobbyShare', url: env.appUrl },
    },
  ];
  if (items.length) {
    graph.push({
      '@type': 'ItemList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    });
  }
  graph.push({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: env.appUrl },
      ...breadcrumb.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 2,
        name: crumb.name,
        item: crumb.url,
      })),
    ],
  });
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function guideJsonLd(guide) {
  const url = absoluteUrl(`/guides/${guide.slug}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        inLanguage: 'en',
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: guide.updated,
        dateModified: guide.updated,
        ...(guide.readMinutes
          ? { timeRequired: `PT${guide.readMinutes}M` }
          : {}),
        ...(guide.category ? { articleSection: guide.category } : {}),
        author: { '@type': 'Organization', name: 'HobbyShare', url: env.appUrl },
        publisher: {
          '@type': 'Organization',
          name: 'HobbyShare',
          logo: { '@type': 'ImageObject', url: absoluteUrl('/icon-512.png') },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: env.appUrl },
          { '@type': 'ListItem', position: 2, name: 'Rental Guides', item: absoluteUrl('/guides') },
          { '@type': 'ListItem', position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };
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
        ...(image ? { image } : {}),
        url,
        ...(ITEM_CONDITIONS[listing.condition]
          ? { itemCondition: ITEM_CONDITIONS[listing.condition] }
          : {}),
        offers: {
          '@type': 'Offer',
          price: listing.dailyPrice,
          priceCurrency: listing.currency,
          availability: 'https://schema.org/InStock',
          businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
          url,
          ...(listing.availability?.to
            ? { priceValidUntil: new Date(listing.availability.to).toISOString().slice(0, 10) }
            : {}),
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: listing.dailyPrice,
            priceCurrency: listing.currency,
            unitCode: 'DAY',
            unitText: 'Day',
          },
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
          { '@type': 'ListItem', position: 1, name: 'Home', item: env.appUrl },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: absoluteUrl('/explore') },
          { '@type': 'ListItem', position: 3, name: listing.title, item: url },
        ],
      },
    ],
  };
}
