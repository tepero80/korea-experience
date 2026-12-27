import Link from 'next/link';
import PlayKorea from '@/components/site/PlayKorea';
import { culturePaths } from '@/lib/culture-tools';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import { LEGACY_TOOLS } from '@/lib/constants';
import { TOOL_REVIEWS } from '@/lib/tool-review';
import { navCopy } from '@/data/localization/navigation';
import { plannerCopy } from '@/data/localization/tools';
import { localePath, type Locale } from '@/lib/i18n';
import {
  LOCALIZED_TOOL_SLUGS,
  getLocalizedLink,
  type LocalizedToolSlug,
} from '@/lib/localized-content';
import { localizedToolMetadata } from './labels';

const sharing: Partial<Record<LocalizedToolSlug, string>> = {
  'trip-budget': 'Compare costs and send friends an estimate they can edit.',
  itinerary: 'Arrange stops and preview exactly what goes into a public link.',
  'packing-checklist': 'Share a checklist for your month. Keep your checkmarks private.',
};

export default function ToolDirectory({ locale }: { locale: Locale }) {
  const t = plannerCopy(locale);
  const nav = navCopy(locale);
  const finder = localizedToolMetadata(locale, 'trip-finder');
  const tools = LOCALIZED_TOOL_SLUGS.filter((slug) => slug !== 'trip-finder').map((slug) => {
    const path = '/tools/' + slug;
    const { title, description } = localizedToolMetadata(locale, slug);
    return {
      href: localePath(locale, path),
      title,
      description: locale === 'en' ? (sharing[slug] ?? description) : description,
    };
  });
  return (
    <div className="wrap library-page">
      <header className="page-intro">
        <p className="eyebrow">{nav('tools')}</p>
        <h1 className="section-title">{t('title')}</h1>
        <p>{t('description')}</p>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[var(--ke-sand)] p-6 md:p-8">
        <div className="max-w-2xl">
          <h2 className="mb-2 text-2xl">{finder.title}</h2>
          <p>{finder.description}</p>
        </div>
        <Link className="button" href={localePath(locale, '/tools/trip-finder')}>
          {t('find')} →
        </Link>
      </section>
      <div className="tools-grid">
        <DiscoveryLink event="directory_leave_by" href="/tools/leave-by" className="tool-card">
          <span className="eyebrow" lang="en">Seoul · English</span>
          <h2 lang="en">When should I leave? ↗</h2>
          <p lang="en">Count back from a flight at Incheon or the last ride home. Save the times for your group.</p>
        </DiscoveryLink>
        {tools.map((t, i) => (
          <a className="tool-card" href={t.href} key={t.href}>
            <span className="eyebrow">0{i + 1}</span>
            <h2>{t.title} ↗</h2>
            <p>{t.description}</p>
          </a>
        ))}
      </div>
      <aside className="answer-box">
        <h2>{t('check')}</h2>
        <p>{t('checkText')}</p>
      </aside>
      <PlayKorea directory />
      <details className="archive-tools">
        <summary>
          {t('quizzes')}
          {locale !== 'en' && ' (' + nav('english') + ')'}
        </summary>
        <p>{t('quizzesDesc')}</p>
        <div className="archive-links">
          {LEGACY_TOOLS.filter(
            (t) => t.href !== '/tools/trip-budget' && !culturePaths.includes(t.href) && !(t.href.split('/').pop()! in TOOL_REVIEWS),
          ).map((t) => (
            <Link href={getLocalizedLink(locale, t.href).href} key={t.href} lang="en" hrefLang="en">
              {t.title}
            </Link>
          ))}
        </div>
      </details>
    </div>
  );
}
