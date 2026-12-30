export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/** No foreign-exchange rates are configured; never silently convert currencies. */
export function convertCurrency(amount, from, to) {
  if (from !== to) throw new Error(`Currency conversion from ${from} to ${to} is not configured.`);
  return roundMoney(amount);
}

/** Multiplier for the same currency only. */
export function currencyFactor(from, to) {
  if (from !== to) throw new Error(`Currency conversion from ${from} to ${to} is not configured.`);
  return 1;
}
