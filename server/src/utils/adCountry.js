import { createRequire } from 'node:module';
import { env } from '../config/env.js';

const require = createRequire(import.meta.url);
let geoip;
let geoipLoaded = false;

/**
 * Resolve the visitor's country without sending their IP to a third party.
 * Headers are used when a CDN is in front of Render; otherwise the bundled
 * GeoLite2 country database is queried in memory. The database is loaded only
 * when no CDN header is present, keeping startup/cold-start fast. Nothing is
 * persisted.
 */
function lookupWithGeoLite(ip) {
  if (!geoipLoaded) {
    geoipLoaded = true;
    try {
      geoip = require('geoip-lite');
    } catch {
      geoip = null;
    }
  }
  if (!geoip) return '';
  const lookedUp = geoip.lookup(ip);
  return lookedUp?.country ? String(lookedUp.country).toUpperCase() : '';
}
function normalizeIp(raw) {
  let ip = String(raw || '').trim();
  if (!ip) return '';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  const zoneIndex = ip.indexOf('%');
  if (zoneIndex !== -1) ip = ip.slice(0, zoneIndex);
  return ip;
}

function validCountry(value) {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : '';
}

export function countryForRequest(req) {
  if (env.adsCountryOverride) return env.adsCountryOverride;

  const edgeCountry = validCountry(req.headers['cf-ipcountry']);
  if (edgeCountry) return edgeCountry;

  const vercelCountry = validCountry(req.headers['x-vercel-ip-country']);
  if (vercelCountry) return vercelCountry;

  const ip = normalizeIp(req.ip || req.socket?.remoteAddress);
  if (!ip) return '';
  return lookupWithGeoLite(ip);
}

/** Ads are only enabled for visitors in the configured countries (supported European countries by default). */
export function adsEnabledForRequest(req) {
  if (!env.adsenseClient) return false;
  return env.adCountries.includes(countryForRequest(req));
}
