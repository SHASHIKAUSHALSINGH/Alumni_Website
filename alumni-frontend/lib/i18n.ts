import common from '../locales/common.json';

export type TranslationKeys = typeof common;

/**
 * Type-safe translation lookup helper for common UI strings.
 * Supports dot-notation keys like "nav.home" or "home.hero.title"
 * and parameter interpolation like t('app.copyright', { year: 2026 }).
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.');
  let result: unknown = common;

  for (const k of keys) {
    if (result && typeof result === 'object' && result !== null && k in result) {
      result = (result as Record<string, unknown>)[k];
    } else {
      return key; // Fallback to key string if not found
    }
  }

  if (typeof result !== 'string') {
    return key;
  }

  let text = result;
  if (params) {
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      text = text.replace(new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g'), String(paramValue));
    });
  }

  return text;
}

export { common };
export default common;
