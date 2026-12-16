import Link from 'next/link';
import { PRACTICAL_TOOLS, LEGACY_TOOLS } from '@/lib/constants';
import { TOOL_REVIEWS } from '@/lib/tool-review';
import { toolMetadata } from '@/lib/seo';
import { TOOLKIT_PREVIEW } from '@/lib/tool-preview';
export const metadata = toolMetadata(TOOLKIT_PREVIEW);
const finder = PRACTICAL_TOOLS.find((tool) => tool.href === '/tools/trip-finder')!;
const sharing: Record<string, string> = {
  '/tools/trip-budget': 'Compare costs and send friends an estimate they can edit.',
  '/tools/itinerary': 'Arrange stops and preview exactly what goes into a public link.',
  '/tools/packing-checklist': 'Share a checklist for your month. Keep your checkmarks private.',
};

export default function Tools() {
  return (
    <div className="wrap library-page">
      <header className="page-intro">
        <p className="eyebrow">Travel tools</p>
        <h1 className="section-title">Plan your trip to Korea</h1>
        <p>Choose a destination, compare costs and share a plan with your travel companions.</p>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[var(--ke-sand)] p-6 md:p-8">
        <div className="max-w-2xl">
          <h2 className="mb-2 text-2xl">{finder.title}</h2>
          <p>{finder.description}</p>
        </div>
        <Link className="button" href={finder.href}>
          Find my trip →
        </Link>
      </section>
      <div className="tools-grid">
        {PRACTICAL_TOOLS.filter((tool) => tool !== finder).map((t, i) => (
          <Link className="tool-card" href={t.href} key={t.href}>
            <span className="eyebrow">0{i + 1}</span>
            <h2>{t.title} ↗</h2>
            <p>{sharing[t.href] ?? t.description}</p>
          </Link>
        ))}
      </div>
      <aside className="answer-box">
        <h2>Keep the final check with the operator.</h2>
        <p>
          Confirm routes, admissions and tickets for your travel date. These tools offer planning
          estimates and do not show live availability or departures.
        </p>
      </aside>
      <details className="archive-tools">
        <summary>Culture quizzes from the archive</summary>
        <p>Entertainment, separate from travel advice. Older quizzes are being reviewed.</p>
        <div className="archive-links">
          {LEGACY_TOOLS.filter(
            (t) => t.href !== '/tools/trip-budget' && !(t.href.split('/').pop()! in TOOL_REVIEWS),
          ).map((t) => (
            <Link href={t.href} key={t.href}>
              {t.title}
            </Link>
          ))}
        </div>
      </details>
    </div>
  );
}
