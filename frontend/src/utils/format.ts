/**
 * Safely accesses deeply nested properties in an object with a default fallback ("N/A" by default).
 */
export function safeGet<T = unknown>(
  obj: unknown,
  path: string,
  fallback: T | string = 'N/A'
): T | string {
  if (obj === null || obj === undefined) return fallback;

  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return fallback;
    }
    current = (current as Record<string, unknown>)[key];
  }

  if (current === null || current === undefined || current === '') {
    return fallback;
  }

  return current as T;
}

/**
 * Format a number/string as percentage string e.g. -10 -> "-10%", 15 -> "+15%"
 */
export function formatPct(val: number | string | undefined | null): string {
  if (val === undefined || val === null || val === '') return 'N/A';
  const num = typeof val === 'number' ? val : parseFloat(val);
  if (isNaN(num)) return 'N/A';
  const prefix = num > 0 ? '+' : '';
  return `${prefix}${num}%`;
}

/**
 * Format price currency string e.g. 50 -> "$50"
 */
export function formatCurrency(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || amount === '') return 'N/A';
  if (typeof amount === 'number') {
    return `$${amount}`;
  }
  if (typeof amount === 'string') {
    return amount.startsWith('$') ? amount : `$${amount}`;
  }
  return 'N/A';
}
