import { editionLink } from './edition-routes';
import type { LocalizedLocale } from './i18n';
import { getEditionRoutes, getLocalizedGuides } from './localized-content';
import { guideHeroPhotograph } from './media';
import { getAllPosts, type PostMetadata } from './posts';
import type { CategoryId } from './taxonomy';

// Medical and long-stay archives remain available in the full library and their earlier collections.
export function categoryPosts(posts: PostMetadata[], slug: string) {
  return posts.filter(
    (post) =>
      post.categoryId === slug &&
      (post.reviewed ||
        (post.legacyCategory !== 'Medical Tourism' &&
          !/digital nomad|alien registration|\bARC\b|long.term|work visa|job application|bank account|jeonse|military service/i.test(
            post.title,
          ))),
  );
}

export function getGuideDirectory(locale: LocalizedLocale, category?: CategoryId) {
  const all = getAllPosts();
  const posts = category ? categoryPosts(all, category) : all;
  const routes = getEditionRoutes();
  const included = new Set(posts.map((post) => post.id));
  const translated = getLocalizedGuides(locale).filter(({ post }) => included.has(post.id));
  const bySlug = new Map(translated.map((guide) => [guide.slug, guide]));
  const english = posts.filter((post) => !bySlug.has(post.slug));
  const reviewed = english.filter((post) => post.reviewed);
  if (category) reviewed.sort((a, b) => a.editorial!.launchOrder - b.editorial!.launchOrder);

  function entry(post: PostMetadata) {
    return {
      id: post.id,
      categoryId: post.categoryId,
      title: bySlug.get(post.slug)?.title ?? post.title,
      ...editionLink(routes, locale, `/blog/${post.slug}`),
    };
  }

  const featured = [];
  for (const post of [...translated.map((guide) => guide.post), ...reviewed]) {
    if (!post.reviewed) continue;
    const photo = guideHeroPhotograph(post.editorial?.heroMediaId, post.image);
    if (!photo) continue;
    featured.push({
      ...entry(post),
      photo,
      excerpt: bySlug.get(post.slug)?.excerpt ?? post.excerpt,
    });
    if (featured.length === 3) break;
  }
  const selected = new Set(featured.map((item) => item.id));
  return {
    total: posts.length,
    featured,
    translated: translated
      .filter(({ post }) => !selected.has(post.id))
      .map(({ post }) => entry(post)),
    english: reviewed.filter((post) => !selected.has(post.id)).map(entry),
    archive: english.filter((post) => !post.reviewed).map(entry),
  };
}
