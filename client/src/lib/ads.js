const rawClient = String(import.meta.env.VITE_ADSENSE_CLIENT || '').trim();
const rawSlot = String(import.meta.env.VITE_ADSENSE_SLOT || '').trim();

/** AdSense publisher IDs look like ca-pub-1234567890123456. */
export const ADSENSE_CLIENT = /^ca-pub-\d{10,}$/.test(rawClient) ? rawClient : '';
export const ADSENSE_SLOT = /^\d+$/.test(rawSlot) ? rawSlot : '';
export const adsConfigured = Boolean(ADSENSE_CLIENT && ADSENSE_SLOT);

if (import.meta.env.DEV && !adsConfigured && (rawClient || rawSlot)) {
  console.warn(
    '[ads] VITE_ADSENSE_CLIENT and VITE_ADSENSE_SLOT must both be valid before ads can render.'
  );
}

let scriptPromise = null;

/**
 * Loads the AdSense library. For EEA/UK visitors the library also delivers
 * Google's certified consent message, which must be configured in
 * AdSense → Privacy & messaging before ads are enabled.
 */
export function loadAdSense(client) {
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

/**
 * Opens Google's consent revocation message (required by its CMP policy so
 * visitors can change their advertising choice later). Returns false when the
 * consent message is not available on this page, so the caller can fall back
 * to the cookie policy.
 */
export function openAdPrivacySettings() {
  if (typeof window === 'undefined') return false;
  if (typeof window.googlefc?.showRevocationMessage !== 'function') return false;
  window.googlefc.showRevocationMessage();
  return true;
}

/**
 * Opens Google's revocation message, loading the consent tooling first when the
 * visitor is on a page without an ad unit. Resolves false when the message is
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
