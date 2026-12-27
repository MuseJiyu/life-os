import { CurrencyCode } from '@/types';

/**
 * Currency helpers ensuring USD (cents) and Somaliland Shilling (whole units)
 * are stored as exact integers and NEVER silently mixed or auto-converted.
 */

export function parseAmountToMinor(input: string, currency: CurrencyCode): number | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  if (currency === 'USD') {
    return Math.round(parsed * 100);
  }
  // SLSH uses whole shillings
  return Math.round(parsed);
}

export function minorToInputString(amountMinor: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    return (amountMinor / 100).toFixed(2).replace(/\.00$/, '');
  }
  return String(Math.round(amountMinor));
}

function addThousandsSeparators(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode,
  options?: { signed?: boolean }
): string {
  const negative = amountMinor < 0;
  const absMinor = Math.abs(Math.round(amountMinor));
  const sign = negative ? '-' : options?.signed && absMinor > 0 ? '+' : '';

  if (currency === 'USD') {
    const dollars = Math.floor(absMinor / 100);
    const cents = String(absMinor % 100).padStart(2, '0');
    return `${sign}$${addThousandsSeparators(String(dollars))}.${cents}`;
  }

  return `${sign}${addThousandsSeparators(String(absMinor))} Sl.Sh`;
}

export function formatSavingsRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) return 'Savings —';
  if (rate < 0) return `Deficit ${Math.abs(Math.round(rate))}%`;
  return `Savings ${Math.round(rate)}%`;
}

export function currencySymbol(currency: CurrencyCode): string {
  return currency === 'USD' ? '$' : 'Sl.Sh';
}

export function currencyLabel(currency: CurrencyCode): string {
  return currency === 'USD' ? 'USD ($)' : 'Somaliland Shilling (Sl.Sh)';
}

/**
 * Explicitly opt-in manual estimate conversion using user-configured rate.
 * Always label the result as an estimate in the UI.
 */
export function estimateEquivalentMinor(
  amountMinor: number,
  from: CurrencyCode,
  slshPerUsd: number
): { currency: CurrencyCode; amountMinor: number } | null {
  if (!Number.isFinite(slshPerUsd) || slshPerUsd <= 0) return null;
  if (from === 'USD') {
    return {
      currency: 'SLSH',
      amountMinor: Math.round((amountMinor / 100) * slshPerUsd),
    };
  }
  return {
    currency: 'USD',
    amountMinor: Math.round((amountMinor / slshPerUsd) * 100),
  };
}
