export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function requireNonEmpty(value: string, fieldLabel: string, maxLength = 200): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${fieldLabel} is required.`;
  if (trimmed.length > maxLength) return `${fieldLabel} must be ${maxLength} characters or fewer.`;
  return null;
}

export function validatePositiveInt(value: string, fieldLabel: string, max = 100000): number | { error: string } {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return { error: `${fieldLabel} must be a whole number.` };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return { error: `${fieldLabel} must be greater than 0.` };
  if (num > max) return { error: `${fieldLabel} must be ${max} or less.` };
  return num;
}

export function validateExchangeRate(value: string): number | { error: string } {
  const cleaned = value.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return { error: 'Enter a valid exchange rate (e.g., 8500 or 10000).' };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) {
    return { error: 'Exchange rate must be greater than 0.' };
  }
  if (num > 10_000_000) {
    return { error: 'Exchange rate looks too large.' };
  }
  return num;
}

export function percentage(part: number, total: number): number | null {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return null;
  const boundedPart = Math.max(0, Math.min(total, part));
  return Math.round((boundedPart / total) * 100);
}
