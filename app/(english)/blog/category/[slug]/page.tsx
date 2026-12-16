import { LOCALIZED_TOOL_SLUGS } from '@/lib/localized-content';
import { EditionLink } from '@/components/localized/Edition';
import {
  CategoryName,
  ReadingText,
  NavText,
  ReadingNav,
  ControlText,
  ToolSummary,
} from '@/components/localized/Reading';
import { TRAVEL_CATEGORIES } from '@/lib/taxonomy';
import { notFound } from 'next/navigation';
import { CATEGORY_HUBS, PRACTICAL_TOOLS } from '@/lib/constants';
import { categoryPosts } from '@/lib/guide-directory';
import { getAllPosts } from '@/lib/posts';
import { breadcrumbSchema, guideCollectionMetadata, jsonLd } from '@/lib/seo';
import BlogCard from '@/components/BlogCard';
type Params = Promise<{ slug: string }>;
export const dynamicParams = false;
export function generateStaticParams() {
  return CATEGORY_HUBS.map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const hub = CATEGORY_HUBS.find((c) => c.slug === slug);
  return hub
    ? guideCollectionMetadata(hub.metaTitle, hub.metaDescription, `/blog/category/${slug}`)
    : { title: 'Category not found', robots: { index: false } };
}
export default async function Hub({ params }: { params: Params }) {
  const { slug } = await params;
  const hub = CATEGORY_HUBS.find((c) => c.slug === slug);
  if (!hub) notFound();
  const all = getAllPosts();
  const posts = hub.legacy
    ? all.filter((post) => post.legacyCategory === hub.name)
    : categoryPosts(all, slug);
  const reviewed = posts
    .filter((p) => p.reviewed)
    .sort((a, b) => a.editorial!.launchOrder - b.editorial!.launchOrder);
  const archive = posts.filter((p) => !p.reviewed);
  const toolIds = new Set(reviewed.flatMap((p) => p.editorial?.tools || []));
  const tools = PRACTICAL_TOOLS.filter((t) => toolIds.has(t.href.split('/').pop()!));
  return (
    <div className="wrap library-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Guides', path: '/blog' },
              { name: hub.name, path: `/blog/category/${slug}` },
            ]),
          ),
        }}
      />
      <ReadingNav className="breadcrumbs" label="breadcrumb">
        <EditionLink href="/">
          <NavText name="home" />
        </EditionLink>
        <span>/</span>
        <EditionLink href="/blog">
          <NavText name="guides" />
        </EditionLink>
        <span>/</span>
        <span>{hub.name}</span>
      </ReadingNav>
      <div className="page-intro">
        <p className="eyebrow">
          {hub.legacy ? <ControlText name="older" /> : 'Find your next answer'}
        </p>
        <h1 className="section-title">{hub.name}</h1>
        <p>{hub.description}</p>
      </div>
      <ReadingNav className="filter-links" label="topics">
        {TRAVEL_CATEGORIES.map((c) => (
          <EditionLink
            key={c.slug}
            href={`/blog/category/${c.slug}`}
            aria-current={slug === c.slug ? 'page' : undefined}
          >
            <CategoryName id={c.slug} />
          </EditionLink>
        ))}
      </ReadingNav>
      {reviewed.length ? (
        <>
          <div className="section-heading">
            <div>
              <p className="eyebrow">Start here</p>
              <h2 className="section-title">Reviewed for your trip.</h2>
            </div>
            <p className="section-intro">
              Each guide shows its sources, conditions, and information check date.
            </p>
          </div>
          <div className="guide-grid">
            {reviewed.map((p, i) => (
              <BlogCard key={p.id} post={p} priority={i < 3} />
            ))}
          </div>
        </>
      ) : null}
      {tools.length ? (
        <section className="guide-tools">
          <p className="eyebrow">Make the next decision easier</p>
          <h2>Useful tools</h2>
          <div>
            {tools.map((tool) => {
              const slug = LOCALIZED_TOOL_SLUGS.find(
                (candidate) => tool.href === '/tools/' + candidate,
              );
              return (
                slug && (
                  <ToolSummary
                    key={slug}
                    slug={slug}
                    title={tool.title}
                    description={tool.description}
                  />
                )
              );
            })}
          </div>
        </section>
      ) : null}
      {archive.length ? (
        <section className="archive-list">
          <h2>
            <ControlText name="olderGuides" />
          </h2>
          <p>
            <ReadingText name="reviewWarning" />
          </p>
          <details className="guide-directory" open={!reviewed.length}>
            <summary>
              <ControlText name="olderTitle" values={{ count: archive.length }} />
            </summary>
            <ul>
              {archive.map((p) => (
                <li key={p.id}>
                  <EditionLink href={`/blog/${p.slug}`}>
                    {p.title} <span aria-hidden="true">↗</span>
                  </EditionLink>
                </li>
              ))}
            </ul>
          </details>
        </section>
      ) : null}
    </div>
  );
}
