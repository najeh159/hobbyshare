import { CURRENCIES } from '../constants.js';

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/** Converts using the supported TND-only rate table. */
export function convertCurrency(amount, from, to) {
  const fromRate = CURRENCIES[from]?.rate ?? 1;
  const toRate = CURRENCIES[to]?.rate ?? 1;
  return roundMoney((Number(amount) / fromRate) * toRate);
}

/** Multiplier that converts a listing price in `from` into `to`. */
export function currencyFactor(from, to) {
  const fromRate = CURRENCIES[from]?.rate ?? 1;
  const toRate = CURRENCIES[to]?.rate ?? 1;
  return toRate / fromRate;
}
