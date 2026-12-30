const rawClient = String(import.meta.env.VITE_ADSENSE_CLIENT || '').trim();
const rawSlot = String(import.meta.env.VITE_ADSENSE_SLOT || '').trim();

/** AdSense publisher IDs look like ca-pub-1234567890123456. */
export const ADSENSE_CLIENT = /^ca-pub-\d{10,}$/.test(rawClient) ? rawClient : '';
export const ADSENSE_SLOT = /^\d+$/.test(rawSlot) ? rawSlot : '';

/**
 * The server injects this meta tag only when the visitor is in an allowed
 * country allowlist, so the ad library and units never load for visitors
 * outside that policy. Ads are currently not served to EEA/UK traffic.
 */
const adsCountryAllowed =
  typeof document !== 'undefined' &&
  document.querySelector('meta[name="hs-ads"][content="enabled"]') !== null;

export const adsConfigured = Boolean(ADSENSE_CLIENT && ADSENSE_SLOT && adsCountryAllowed);

if (import.meta.env.DEV && adsCountryAllowed && !adsConfigured && (rawClient || rawSlot)) {
  console.warn(
    '[ads] VITE_ADSENSE_CLIENT and VITE_ADSENSE_SLOT must both be valid before ads can render.'
  );
}

let scriptPromise = null;

/**
 * Loads the AdSense library only when the server has approved the request. The server
 * already injects the script into HTML; this keeps programmatic loading gated
 * to the same condition.
 */
export function loadAdSense(client) {
  if (!adsCountryAllowed) {
    return Promise.reject(new Error('Advertising is unavailable for this visitor.'));
  }
  if (!client) return Promise.reject(new Error('AdSense publisher ID is missing.'));
  if (typeof window === 'undefined') return Promise.reject(new Error('No browser window.'));
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-hs-adsense]');
    if (existing) {
      if (window.googlefc || window.adsbygoogle) return resolve();
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', () => reject(new Error('AdSense failed to load.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.hsAdsense = 'true';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      client
    )}`;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('AdSense failed to load.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/** Opens Google's privacy tools when available so visitors can manage ad preferences. */
export function openAdPrivacySettings() {
  if (!adsCountryAllowed) return false;
  if (typeof window === 'undefined') return false;
  if (typeof window.googlefc?.showRevocationMessage !== 'function') return false;
  window.googlefc.showRevocationMessage();
  return true;
}

/**
 * Opens Google's privacy tools, loading the ad library first when the visitor
 * is on a page without an ad unit. Resolves false when the tools are
 * unavailable so the caller can fall back to the cookie policy.
 */
export async function loadAdPrivacySettings() {
  if (openAdPrivacySettings()) return true;
  if (!adsConfigured) return false;

  try {
    await loadAdSense(ADSENSE_CLIENT);
  } catch {
    return false;
  }

  const deadline = Date.now() + 2500;
  while (Date.now() < deadline) {
    if (openAdPrivacySettings()) return true;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return false;
}
