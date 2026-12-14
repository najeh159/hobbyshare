import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { ApiError } from './ApiError.js';

/** Normalizes an international phone number to E.164, or throws a 400. */
export function normalizePhone(raw) {
  const parsed = parsePhoneNumberFromString(String(raw || '').trim());
  if (!parsed || !parsed.isValid()) {
    throw new ApiError(400, 'اكتب رقم تيليفون دولي صحيح، كيف +216 20 123 456.', [
      { path: 'phone', message: 'اكتب رقم تيليفون دولي صحيح، كيف +216 20 123 456.' },
    ]);
  }
  return parsed.number;
}
