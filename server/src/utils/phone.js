import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { ApiError } from './ApiError.js';

/** Normalizes an international phone number to E.164, or throws a 400. */
export function normalizePhone(raw) {
  const parsed = parsePhoneNumberFromString(String(raw || '').trim());
  if (!parsed || !parsed.isValid()) {
    throw new ApiError(400, 'Enter a valid international phone number, e.g. +31 6 1234 5678.', [
      { path: 'phone', message: 'Enter a valid international phone number, e.g. +31 6 1234 5678.' },
    ]);
  }
  return parsed.number;
}
