import { useEffect } from 'react';

const DEFAULT_TITLE = 'HobbyShare — كرّي حوايج الهوايات من ناس قريبين منك';
const DEFAULT_DESCRIPTION =
  'كرّي سكيت، كاميرات، ڨيتارات، حوايج التخييم وأكثر من ناس قريبين منك. هوايتك الجاية تبدا من هنا.';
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
    const picture = absoluteImage(image) || DEFAULT_OG_IMAGE;

    // Defer the title so it wins over the generic route-title manager.
    const timer = window.setTimeout(() => {
      document.title = title;
    }, 0);

    ensureMeta('name', 'description').content = description;
    ensureCanonical().href = canonicalUrl;

    ensureMeta('property', 'og:site_name').content = 'HobbyShare';
    ensureMeta('property', 'og:locale').content =
      document.documentElement.lang === 'fr' ? 'fr_FR' : 'ar_TN';
    ensureMeta('property', 'og:type').content = type;
    ensureMeta('property', 'og:title').content = title;
    ensureMeta('property', 'og:description').content = description;
    ensureMeta('property', 'og:url').content = canonicalUrl;
    ensureMeta('property', 'og:image').content = picture;
    ensureMeta('property', 'og:image:alt').content = title;
    ensureMeta('name', 'twitter:card').content = 'summary_large_image';
    ensureMeta('name', 'twitter:title').content = title;
    ensureMeta('name', 'twitter:description').content = description;
    ensureMeta('name', 'twitter:image').content = picture;

    ensureMeta('name', 'robots').content = noindex
      ? 'noindex,nofollow'
      : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';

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

export const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&h=630&q=80';

export function websiteJsonLd() {
  const origin = window.location.origin;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: 'HobbyShare',
        alternateName: 'HobbyShare تونس',
        url: origin,
        inLanguage: 'ar',
        description:
          'منصّة تونسية لكراء حوايج الهوايات بين الناس — سكيت، كاميرات، ڨيتارات، خيام وأكثر، بالدينار التونسي.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/explore?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: 'HobbyShare',
        url: origin,
        logo: `${origin}/icon-512.png`,
        areaServed: { '@type': 'Country', name: 'Tunisia' },
        contactPoint: {
          '@type': 'ContactPoint',
          email: 'najehzayoud573@gmail.com',
          contactType: 'customer support',
          availableLanguage: ['ar', 'fr'],
        },
      },
    ],
  };
}

export function guideJsonLd(guide) {
  if (!guide) return null;
  const origin = window.location.origin;
  const url = `${origin}/guides/${guide.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        inLanguage: 'ar',
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: guide.updated,
        dateModified: guide.updated,
        ...(guide.readMinutes ? { timeRequired: `PT${guide.readMinutes}M` } : {}),
        ...(guide.category ? { articleSection: guide.category } : {}),
        author: { '@type': 'Organization', name: 'HobbyShare', url: origin },
        publisher: {
          '@type': 'Organization',
          name: 'HobbyShare',
          logo: { '@type': 'ImageObject', url: `${origin}/icon-512.png` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: origin },
          { '@type': 'ListItem', position: 2, name: 'أدلّة الكراء', item: `${origin}/guides` },
          { '@type': 'ListItem', position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };
}

const ITEM_CONDITIONS = {
  New: 'https://schema.org/NewCondition',
  'Like new': 'https://schema.org/UsedCondition',
  Good: 'https://schema.org/UsedCondition',
  Fair: 'https://schema.org/DamagedCondition',
};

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
          ...(listing.availability?.to ? { priceValidUntil: listing.availability.to } : {}),
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: listing.dailyPrice,
            priceCurrency: listing.currency,
            unitCode: 'DAY',
            unitText: 'يوم',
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
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: origin },
          { '@type': 'ListItem', position: 2, name: 'استكشاف', item: `${origin}/explore` },
          { '@type': 'ListItem', position: 3, name: listing.title, item: url },
        ],
      },
    ],
  };
}
