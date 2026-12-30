import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { ApiError } from './ApiError.js';

/** Normalizes an international phone number to E.164, or throws a 400. */
export function normalizePhone(raw) {
  const parsed = parsePhoneNumberFromString(String(raw || '').trim());
  if (!parsed || !parsed.isValid()) {
    throw new ApiError(400, 'Please provide a valid international phone number, including its country code.', [
      { path: 'phone', message: 'Please provide a valid international phone number, including its country code.' },
    ]);
  }
  return parsed.number;
}
