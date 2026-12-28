/**
 * Shared number formatting — tabular-figure-friendly price strings
 * identical to how prices appear in the specs card and WhatsApp message.
 */
export function formatAmount(value: number): string {
  return value.toLocaleString('en-US');
}

/** Percentage discount between a struck-through price and the current one. */
export function discountPercent(priceSar: number, priceSarWas: number): number {
  if (priceSarWas <= priceSar) return 0;
  return Math.round(((priceSarWas - priceSar) / priceSarWas) * 100);
}
