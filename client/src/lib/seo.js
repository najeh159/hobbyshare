import { useEffect } from 'react';

const DEFAULT_TITLE = 'HobbyShare — Rent hobby gear from people nearby';
const DEFAULT_DESCRIPTION =
  'Rent skateboards, cameras, guitars, camping gear and more from people nearby. Your next hobby starts here.';
const JSON_LD_ID = 'hs-page-jsonld';

function ensureMeta(attr, key) {
  let element = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  return element;
}

function ensureCanonical() {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  return link;
}

function absoluteImage(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image)) return image;
  return `${window.location.origin}${image.startsWith('/') ? '' : '/'}${image}`;
}

/**
 * Applies per-page title, description, canonical, Open Graph/Twitter tags and
 * optional JSON-LD. Server-side injection covers crawlers; this keeps the
 * client in sync when navigating without a reload.
 */
export function useSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  image = '',
  type = 'website',
  url,
  jsonLd = null,
  noindex = false,
} = {}) {
  const json = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const canonicalUrl = url || `${window.location.origin}${window.location.pathname}`;
    const picture = absoluteImage(image);

    // Defer the title so it wins over the generic route-title manager.
    const timer = window.setTimeout(() => {
      document.title = title;
    }, 0);

    ensureMeta('name', 'description').content = description;
    ensureCanonical().href = canonicalUrl;

    ensureMeta('property', 'og:site_name').content = 'HobbyShare';
    ensureMeta('property', 'og:type').content = type;
    ensureMeta('property', 'og:title').content = title;
    ensureMeta('property', 'og:description').content = description;
    ensureMeta('property', 'og:url').content = canonicalUrl;
    ensureMeta('name', 'twitter:card').content = picture ? 'summary_large_image' : 'summary';
    ensureMeta('name', 'twitter:title').content = title;
    ensureMeta('name', 'twitter:description').content = description;

    if (picture) {
      ensureMeta('property', 'og:image').content = picture;
      ensureMeta('name', 'twitter:image').content = picture;
    }

    ensureMeta('name', 'robots').content = noindex ? 'noindex,nofollow' : 'index,follow';

    let script = document.getElementById(JSON_LD_ID);
    if (json) {
      if (!script) {
        script = document.createElement('script');
        script.id = JSON_LD_ID;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = json;
    } else if (script) {
      script.remove();
    }

    return () => {
      window.clearTimeout(timer);
      const current = document.getElementById(JSON_LD_ID);
      if (current && current.textContent === json) current.remove();
    };
  }, [title, description, image, type, url, json, noindex]);
}

export { DEFAULT_TITLE, DEFAULT_DESCRIPTION };

export function listingJsonLd(listing) {
  if (!listing) return null;
  const origin = window.location.origin;
  const url = `${origin}/item/${listing.id}`;
  const image =
    listing.images?.length && listing.images[0]
      ? absoluteImage(listing.images[0]) || `${origin}${listing.images[0]}`
      : '';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: listing.title,
        description: listing.description,
        category: listing.category,
        ...(image ? { image: [image] } : {}),
        url,
        offers: {
          '@type': 'Offer',
          price: listing.dailyPrice,
          priceCurrency: listing.currency,
          availability: 'https://schema.org/InStock',
          url,
          ...(listing.availability?.to ? { priceValidUntil: listing.availability.to } : {}),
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
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: `${origin}/explore` },
          { '@type': 'ListItem', position: 3, name: listing.title, item: url },
        ],
      },
    ],
  };
}
