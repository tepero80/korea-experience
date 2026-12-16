import { LANGUAGES, type Locale } from '@/lib/i18n';
import { KRW } from '@/lib/travel-tools';
import { calculatorCopy } from './calculator-copy';
import { budgetCopy } from './budget-copy';
import { boardCopy } from './board-copy';
import { accountCopy } from './account-copy';
import { messageReader } from '@/lib/message-reader';

const messages = { ...calculatorCopy, ...budgetCopy, ...boardCopy, ...accountCopy };

export function toolCopy(locale: Locale) {
  return messageReader(messages, locale);
}

export function toolCurrency(locale: Locale) {
  if (locale === 'en') return KRW;
  return new Intl.NumberFormat(LANGUAGES[locale].tag, {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
  });
}

export { localizedShareUrl } from '@/lib/i18n';
