import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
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

export default function ExploreMap({ listings = [], loading = false }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [50.2, 8.5],
      zoom: 4,
      scrollWheelZoom: false,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    // Enable wheel zoom only after a deliberate click, so page scroll is not trapped.
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());

    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);
    window.setTimeout(() => map.invalidateSize(), 80);

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const located = listings.filter(hasCoordinates);

    located.forEach((listing) => {
      const lat = Number(listing.location.coordinates.lat);
      const lng = Number(listing.location.coordinates.lng);
      const price = `${listing.currency} ${listing.dailyPrice}`;
      const marker = L.marker([lat, lng], { icon: pinIcon, title: listing.title });
      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,system-ui,sans-serif;">
          <a href="/item/${escapeHtml(listing.id)}" style="font-weight:600;color:#161616;text-decoration:none;font-size:13px;line-height:18px;display:block;">${escapeHtml(listing.title)}</a>
          <p style="margin:6px 0 0;font-size:11px;color:#6f6b63;">${escapeHtml(listing.location.city)}, ${escapeHtml(listing.location.country)}</p>
          <p style="margin:4px 0 0;font-size:12px;font-weight:600;color:#161616;">${escapeHtml(price)} <span style="font-weight:400;color:#6f6b63;">/ day</span></p>
        </div>`
      );
      marker.addTo(layer);
    });

    if (located.length === 1) {
      map.setView([Number(located[0].location.coordinates.lat), Number(located[0].location.coordinates.lng)], 10);
    } else if (located.length > 1) {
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
  }, [listings]);

  const missing = listings.filter((listing) => !hasCoordinates(listing)).length;

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      <div className="relative">
        <div ref={containerRef} className="z-0 h-[520px] w-full" aria-label="Map of rental listings" />
        {loading && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-surface/70 text-sm text-muted backdrop-blur-sm">
            Loading map…
          </div>
        )}
        {!loading && listings.length === 0 && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-surface/80 px-6 text-center text-sm text-muted backdrop-blur-sm">
            No listings match these filters.
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11px] text-muted">
        <span>Map data © OpenStreetMap contributors · markers link to each listing.</span>
        {missing > 0 && (
          <span>
            {missing} {missing === 1 ? 'listing has' : 'listings have'} no map position yet.
          </span>
        )}
      </div>
    </div>
  );
}
