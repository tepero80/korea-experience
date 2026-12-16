import { EditionLink } from '@/components/localized/Edition';
import {
  CategoryHeading,
  CategoryName,
  ControlText,
  ReadingNav,
  TopicDescription,
} from '@/components/localized/Reading';
import { guideCollectionMetadata } from '@/lib/seo';
import { LEGACY_CATEGORY_HUBS, TRAVEL_CATEGORIES } from '@/lib/taxonomy';
export const metadata = guideCollectionMetadata(
  'Korea travel guides by category',
  'Choose from eight travel collections covering plans, airports, accommodation, places, food, shopping, culture, and travel essentials.',
  '/blog/category',
);
export default function Categories() {
  return (
    <div className="wrap library-page">
      <div className="page-intro">
        <p className="eyebrow">
          <ControlText name="question" />
        </p>
        <h1 className="section-title">
          <CategoryHeading />
        </h1>
        <p>
          <ControlText name="libraryIntro" />
        </p>
      </div>
      <div className="category-grid">
        {TRAVEL_CATEGORIES.map((c) => (
          <EditionLink key={c.slug} href={`/blog/category/${c.slug}`}>
            <span className="category-number">{c.icon}</span>
            <h2>
              <CategoryName id={c.slug} />
            </h2>
            <p>
              <TopicDescription id={c.slug} original={c.description} />
            </p>
          </EditionLink>
        ))}
      </div>
      <details className="guide-directory">
        <summary>
          <ControlText name="older" />
        </summary>
        <ReadingNav label="older" className="filter-links">
          {LEGACY_CATEGORY_HUBS.map((category) => (
            <EditionLink lang="en" key={category.slug} href={`/blog/category/${category.slug}`}>
              {category.name}
            </EditionLink>
          ))}
        </ReadingNav>
      </details>
    </div>
  );
}
