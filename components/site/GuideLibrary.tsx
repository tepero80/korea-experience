import { EditionLink } from '@/components/localized/Edition';
import {
  ReadingNav,
  CategoryName,
  ControlText,
  PageControls,
  Pagination,
} from '@/components/localized/Reading';
import BlogCard from '@/components/BlogCard';
import AdSlot from './AdSlot';
import { getAllPosts } from '@/lib/posts';
import { TRAVEL_CATEGORIES } from '@/lib/taxonomy';
export const GUIDES_PER_PAGE = 24;

export default function GuideLibrary({ page = 1 }: { page?: number }) {
  const all = getAllPosts();
  const count = Math.ceil(all.length / GUIDES_PER_PAGE);
  const slice = all.slice((page - 1) * GUIDES_PER_PAGE, page * GUIDES_PER_PAGE);
  return (
    <div className="wrap library-page">
      <div className="page-intro">
        <h1 className="section-title">
          <ControlText name="library" />
        </h1>
        <p>
          <ControlText name="libraryIntro" />
        </p>
      </div>
      <ReadingNav className="filter-links" label="topics">
        <EditionLink href="/blog" aria-current={page === 1 ? 'page' : undefined}>
          <ControlText name="allGuides" />
        </EditionLink>
        {TRAVEL_CATEGORIES.map((c) => (
          <EditionLink key={c.slug} href={'/blog/category/' + c.slug}>
            <CategoryName id={c.slug} />
          </EditionLink>
        ))}
      </ReadingNav>
      <PageControls page={page} total={count} count={all.length} />
      <h2 className="sr-only">
        <ControlText name="results" />
      </h2>
      <div className="guide-grid">
        {slice.map((p, i) => (
          <BlogCard key={p.id} post={p} priority={i < 3} />
        ))}
      </div>
      <Pagination page={page} total={count} />
      {slice.some((post) => post.reviewed) && <AdSlot key={page} />}
    </div>
  );
}
