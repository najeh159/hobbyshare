import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MAP_CENTER, MAP_ZOOM } from '../../lib/constants.js';

function formatDinar(amount) {
  const value = Number(amount) || 0;
  return `${new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 2 }).format(value)} د.ت`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
// Keyless fallback. CARTO's keyless basemaps now answer with “API KEY REQUIRED”,
// and OpenStreetMap's tile policy allows only modest app use, so a blocked or
// throttled tile server should not leave renters staring at a grey box.
const FALLBACK_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const FALLBACK_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, HERE, Garmin, &copy; OpenStreetMap contributors';

export function parseBbox(value) {
  if (typeof value !== 'string') return null;
  const parts = value.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) return null;
  const [south, west, north, east] = parts;
  if (north <= south || east <= west) return null;
  return {
    south,
    west,
    north,
    east,
    leafletBounds: [
      [south, west],
      [north, east],
    ],
  };
}

// Four decimals is about 11 m — far finer than the city-level coordinates this
// app stores, but stable enough that a repeated pan does not resample the world.
function boundsToBbox(bounds) {
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const round = (value) => (Math.round(value * 10000) / 10000).toFixed(4);
  return [sw.lat, sw.lng, ne.lat, ne.lng].map(round).join(',');
}

function hasCoordinates(listing) {
  const { lat, lng } = listing.location?.coordinates || {};
  return typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng);
}

const pinIcon = L.divIcon({
  className: 'hs-map-pin',
  html: '<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:999px;background:#161616;border:2px solid #f6f4ee;box-shadow:0 3px 10px rgba(0,0,0,.25);color:#d7f36a;font-size:13px;font-weight:700;">•</span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -12],
});

// Coordinates come from a city-level lookup, so every listing in Djerba shares
// one point. Stacking the whole catalogue on one pin hides most of it; group by
// rounded coordinates instead and list the group in the popup.
function groupIcon(count) {
  return L.divIcon({
    className: 'hs-map-pin hs-map-cluster',
    html: `<span style="display:grid;place-items:center;width:34px;height:34px;border-radius:999px;background:#161616;border:2px solid #f6f4ee;box-shadow:0 3px 10px rgba(0,0,0,.25);color:#d7f36a;font-size:12px;font-weight:700;">${count}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -15],
  });
}

export default function ExploreMap({
  listings = [],
  loading = false,
  bounds = '',
  autoFit = true,
  onViewportChange,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
  // Until this timestamp, moveend events come from our own fit, not the person.
  const suppressUntilRef = useRef(0);
  const onViewportChangeRef = useRef(onViewportChange);
  onViewportChangeRef.current = onViewportChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: MAP_CENTER,
      zoom: MAP_ZOOM,
      scrollWheelZoom: false,
      zoomControl: true,
    });
    // The page answers with `Referrer-Policy: strict-origin-when-cross-origin`
    // so these tile requests carry our origin. With `no-referrer` OpenStreetMap
    // cannot identify the app and answers with “403 Access blocked”.
    const baseTiles = L.tileLayer(OSM_TILES, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
    }).addTo(map);

    let tileErrors = 0;
    let usingFallback = false;
    baseTiles.on('tileerror', () => {
      if (usingFallback) return;
      tileErrors += 1;
      if (tileErrors < 3) return;
      usingFallback = true;
      map.removeLayer(baseTiles);
      L.tileLayer(FALLBACK_TILES, { maxZoom: 19, attribution: FALLBACK_ATTRIBUTION }).addTo(map);
    });
    // Enable wheel zoom only after a deliberate click, so page scroll is not trapped.
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());

    // Report the viewport only when the person moved the map themselves, so a
    // programmatic fit-to-results does not immediately offer “Search this area”.
    map.on('moveend', () => {
      if (Date.now() < suppressUntilRef.current) {
        // A programmatic fit is not a request to search a new area: reset the
        // pending box so the offer does not linger after filters change. The
        // window covers both the pan and the zoom event of an animated fit.
        onViewportChangeRef.current?.('');
        return;
      }
      onViewportChangeRef.current?.(boundsToBbox(map.getBounds()));
    });

    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);

    const initial = parseBbox(bounds);
    window.setTimeout(() => {
      map.invalidateSize();
      if (initial) {
        suppressUntilRef.current = Date.now() + 700;
        map.fitBounds(initial.leafletBounds);
      }
    }, 80);

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
    // The map is created once; the initial bounds come from the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const located = listings.filter(hasCoordinates);

    const groups = new Map();
    located.forEach((listing) => {
      const lat = Number(listing.location.coordinates.lat);
      const lng = Number(listing.location.coordinates.lng);
      const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
      if (!groups.has(key)) {
        groups.set(key, { lat, lng, city: listing.location.city, country: listing.location.country, items: [] });
      }
      groups.get(key).items.push(listing);
    });

    groups.forEach((group) => {
      const { lat, lng, items } = group;
      const single = items.length === 1;
      const marker = L.marker([lat, lng], {
        icon: single ? pinIcon : groupIcon(items.length),
        title: single ? items[0].title : `${items.length} إعلانات في ${group.city}`,
      });

      if (single) {
        const listing = items[0];
        const price = formatDinar(listing.dailyPrice);
        marker.bindPopup(
          `<div dir="rtl" style="min-width:190px;font-family:Cairo,Tajawal,system-ui,sans-serif;text-align:right;">
            <a href="/item/${escapeHtml(listing.id)}" style="font-weight:600;color:#161616;text-decoration:none;font-size:13px;line-height:20px;display:block;">${escapeHtml(listing.title)}</a>
            <p style="margin:6px 0 0;font-size:11px;color:#6f6b63;">${escapeHtml(listing.location.city)}, ${escapeHtml(listing.location.country)}</p>
            <p style="margin:4px 0 0;font-size:12px;font-weight:600;color:#161616;">${escapeHtml(price)} <span style="font-weight:400;color:#6f6b63;">/ النهار</span></p>
          </div>`
        );
      } else {
        const rows = items
          .map(
            (listing) =>
              `<li style="margin:0 0 5px;"><a href="/item/${escapeHtml(listing.id)}" style="color:#161616;text-decoration:none;font-size:12px;line-height:18px;">${escapeHtml(listing.title)}</a> <span style="color:#6f6b63;font-size:11px;white-space:nowrap;">${escapeHtml(formatDinar(listing.dailyPrice))}</span></li>`
          )
          .join('');
        marker.bindPopup(
          `<div dir="rtl" style="min-width:230px;font-family:Cairo,Tajawal,system-ui,sans-serif;text-align:right;">
            <p style="margin:0 0 6px;font-size:11px;color:#6f6b63;">${escapeHtml(`${items.length} إعلانات · ${group.city}, ${group.country}`)}</p>
            <ul style="margin:0;padding:0 14px 0 0;max-height:220px;overflow:auto;">${rows}</ul>
            <p style="margin:6px 0 0;font-size:10px;color:#6f6b63;">الأسعار في النهار.</p>
          </div>`
        );
      }

      marker.addTo(layer);
    });

    if (autoFit && located.length === 1) {
      suppressUntilRef.current = Date.now() + 700;
      map.setView([Number(located[0].location.coordinates.lat), Number(located[0].location.coordinates.lng)], 10);
    } else if (autoFit && located.length > 1) {
      suppressUntilRef.current = Date.now() + 700;
      map.fitBounds(
        L.latLngBounds(
          located.map((listing) => [
            Number(listing.location.coordinates.lat),
            Number(listing.location.coordinates.lng),
          ])
        ),
        { padding: [32, 32], maxZoom: 10 }
      );
    }
  }, [listings, autoFit]);

  const missing = listings.filter((listing) => !hasCoordinates(listing)).length;

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      <div className="relative">
        <div ref={containerRef} className="z-0 h-[520px] w-full" aria-label="خريطة الإعلانات" />
        {loading && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-surface/70 text-sm text-muted backdrop-blur-sm">
            الخريطة تتحمّل…
          </div>
        )}
        {!loading && listings.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-surface/80 px-6 text-center text-sm text-muted backdrop-blur-sm">
            ما فمّاش إعلانات في المنطقة هذي. حرّك الخريطة ولا صغّرها وقلّب أوسع.
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11px] text-muted">
        <span>الخريطة © مساهمو OpenStreetMap · العلامات تودّي للإعلانات.</span>
        {missing > 0 && (
          <span>
            {missing} {missing === 1 ? 'إعلان ما عندوش' : 'إعلانات ما عندهمش'} موقع في الخريطة.
          </span>
        )}
      </div>
    </div>
  );
}
