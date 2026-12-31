import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, ADSENSE_SLOT, adsConfigured, loadAdSense } from '../../lib/ads.js';

const pushedElements = new WeakSet();

/**
 * A responsive AdSense unit. Units are only requested for visitors in
 * supported European countries; the server withholds the AdSense library and
 * this component renders nothing for everyone else.
 */
export default function AdSlot({ className = '' }) {
  const adRef = useRef(null);

  useEffect(() => {
    if (!adsConfigured) return undefined;
    const element = adRef.current;
    if (!element) return undefined;

    let cancelled = false;
    loadAdSense(ADSENSE_CLIENT)
      .then(() => {
        if (cancelled || !adRef.current || pushedElements.has(adRef.current)) return;
        pushedElements.add(adRef.current);
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      })
      .catch((error) => {
        console.error('[adsense]', error.message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!adsConfigured) return null;

  return (
    <aside className={className} aria-label="Advertisement">
      <p className="mb-2 text-[10px] font-semibold text-muted">Advertisement</p>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface p-1">
        <ins
          ref={adRef}
          className="adsbygoogle block min-h-[280px] sm:min-h-[120px]"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={ADSENSE_SLOT}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
