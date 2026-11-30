import { TRANSLATED_LOCALES, type Locale } from '@/lib/i18n';

type MessageRow = readonly [string, string, string, string, string, string, string, string];

export function messageReader<Key extends string>(
  messages: Record<Key, MessageRow>,
  locale: Locale,
) {
  const index = locale === 'en' ? 0 : TRANSLATED_LOCALES.indexOf(locale) + 1;
  return (message: Key, values: Record<string, number | string> = {}) =>
    messages[message][index].replace(/\{(\w+)\}/g, (placeholder, key: string) =>
      Object.hasOwn(values, key) ? String(values[key]) : placeholder,
    );
}
