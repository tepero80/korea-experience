import type { ReactNode } from 'react';
import CityGallery from '@/components/postcards/CityGallery';
import PostcardAtlas from '@/components/postcards/PostcardAtlas';
import { atlasLabels, galleryLabels, photoCopy, postcardCopy } from '@/data/localization/postcards';
import { cityScenes, type CitySlide } from '@/lib/city-scenes';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuide } from '@/lib/localized-content';
import { featuredCities, homePostcards } from '@/lib/postcards';

function localizedScene(locale: LocalizedLocale, { photo, href }: Pick<CitySlide, 'photo' | 'href'>) {
  const copy = photoCopy(photo.id, locale);
  const guide = getLocalizedGuide(locale, href.slice('/blog/'.length));
  return {
    photo: { ...photo, alt: copy.alt },
    title: copy.place,
    note: guide?.title ?? copy.route ?? copy.place,
    href: guide ? localePath(locale, href) : href,
    englishFallback: !guide,
  };
}

export function LocalizedAtlas({ locale, children }: { locale: LocalizedLocale; children: ReactNode }) {
  const cities = homePostcards().map((city) => {
    const copy = photoCopy(city.photo.id, locale);
    return {
      ...city,
      ...postcardCopy(city.id, locale),
      href: localePath(locale, city.href),
      place: copy.place,
      photo: { ...city.photo, alt: copy.alt },
      guides: city.guides.map((guide) => {
        const { photo, note, href, englishFallback } = localizedScene(locale, guide);
        return { photo, title: note, href, englishFallback };
      }),
    };
  });
  return <PostcardAtlas cities={cities} labels={atlasLabels(locale)}>{children}</PostcardAtlas>;
}

export function LocalizedGallery({ locale, region, name }: {
  locale: LocalizedLocale;
  region: Parameters<typeof cityScenes>[0];
  name: string;
}) {
  const onMap = featuredCities.some(({ id }) => id === region.id);
  const slides = cityScenes(region).map((slide) => localizedScene(locale, slide));
  return (
    <CityGallery
      localized
      city={region.id}
      title={name}
      secondaryTitle={locale === 'ko' ? undefined : region.nameKo.split('·')[0]}
      backHref={onMap ? localePath(locale, '/') + '#map-' + region.id : localePath(locale, '/destinations')}
      slides={slides}
      labels={galleryLabels(locale)}
    />
  );
}
