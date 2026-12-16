import { plannerCopy } from '@/data/localization/tools';
import type { Locale } from '@/lib/i18n';
import type { LocalizedToolSlug } from '@/lib/localized-content';
import { calculatorCopy } from './calculator-copy';
import { messageReader } from '@/lib/message-reader';

export function localizedToolMetadata(locale: Locale, slug: LocalizedToolSlug) {
  const t = messageReader(calculatorCopy, locale);
  const p = plannerCopy(locale);
  switch (slug) {
    case 'transit-pass':
      return { title: t('transitTitle'), description: t('transitDescription') };
    case 'trip-budget':
      return { title: t('budgetTitle'), description: t('budgetDescription') };
    case 'itinerary':
      return { title: t('itineraryTitle'), description: t('itineraryDescription') };
    case 'trip-finder':
      return { title: p('finder'), description: p('finderDesc') };
    case 'airport-transfer':
      return { title: p('airport'), description: p('airportDesc') };
    case 'packing-checklist':
      return { title: p('packing'), description: p('packingDesc') };
    case 'rainy-day':
      return { title: p('rain'), description: p('rainDesc') };
  }
}
