import type { ReactNode } from 'react';
import CityGallery from '@/components/postcards/CityGallery';
import PostcardAtlas from '@/components/postcards/PostcardAtlas';
import { atlasLabels, galleryLabels, photoCopy, postcardCopy } from '@/data/localization/postcards';
import { cityScenes, type CitySlide } from '@/lib/city-scenes';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedLink } from '@/lib/localized-content';
import { featuredCities, homePostcards } from '@/lib/postcards';

type GuideIndex = ReadonlyMap<string, { title: string }>;

function localizedScene(
  locale: LocalizedLocale,
  translations: GuideIndex,
  { photo, href }: Pick<CitySlide, 'photo' | 'href'>,
) {
  const copy = photoCopy(photo.id, locale);
  const guide = translations.get(href.slice('/blog/'.length));
  return {
    photo: { ...photo, alt: copy.alt, caption: copy.caption ?? photo.caption },
    captionLang: photo.caption && !copy.caption ? ('en' as const) : undefined,
    title: copy.place,
    note: guide?.title ?? copy.route ?? copy.place,
    ...getLocalizedLink(locale, href),
  };
}

export function LocalizedAtlas({
  locale,
  translations,
  children,
}: {
  locale: LocalizedLocale;
  translations: GuideIndex;
  children: ReactNode;
}) {
  const cities = homePostcards().map((city) => {
    const copy = photoCopy(city.photo.id, locale);
    return {
      ...city,
      ...postcardCopy(city.id, locale),
      href: localePath(locale, city.href),
      place: copy.place,
      photo: { ...city.photo, alt: copy.alt },
      guides: city.guides.map((guide) => {
        const { photo, note, href, englishFallback } = localizedScene(locale, translations, guide);
        return { photo, title: note, href, englishFallback };
      }),
    };
  });
  return (
    <PostcardAtlas cities={cities} labels={atlasLabels(locale)}>
      {children}
    </PostcardAtlas>
  );
}

export function LocalizedGallery({
  locale,
  region,
  name,
  translations,
}: {
  translations: GuideIndex;
  locale: LocalizedLocale;
  region: Parameters<typeof cityScenes>[0];
  name: string;
}) {
  const onMap = featuredCities.some(({ id }) => id === region.id);
  const slides = cityScenes(region).map((slide) => localizedScene(locale, translations, slide));
  return (
    <CityGallery
      locale={locale}
      city={region.id}
      title={name}
      secondaryTitle={locale === 'ko' ? undefined : region.nameKo.split('·')[0]}
      backToMap={onMap}
      slides={slides}
      labels={galleryLabels(locale)}
    />
  );
}
