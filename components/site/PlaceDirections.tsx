'use client';
import { useEdition } from '@/components/localized/Edition';
import { LANGUAGES } from '@/lib/i18n';
import type { Place } from '@/lib/content-types';
import { googleMapsSearch } from '@/lib/google-maps';

export default function PlaceDirections({ place }: { place: Place }) {
  const { locale } = useEdition();
  const name = encodeURIComponent(place.nameKo);
  const naverQuery = encodeURIComponent(place.naverMapQuery ?? place.nameKo);
  const coordinates = `${place.latitude},${place.longitude}`;
  const links = [
    {
      label: locale === 'ko' ? '네이버 지도' : 'Naver Map',
      url: `https://map.naver.com/p/search/${naverQuery}`,
    },
    {
      label: locale === 'ko' ? '카카오맵' : 'Kakao Map',
      url: `https://map.kakao.com/link/map/${name},${coordinates}`,
    },
    { label: locale === 'ko' ? 'Google 지도' : 'Google Maps', url: googleMapsSearch(coordinates) },
  ];

  return links.map(({ label, url }) => (
    <a
      key={label}
      href={url}
      lang={LANGUAGES[locale].tag}
      aria-label={
        locale === 'en'
          ? label + ' for ' + place.name
          : label + ' · ' + (locale === 'ko' ? place.nameKo : place.name)
      }
      target="_blank"
      rel="noopener noreferrer"
    >
      {label} <span aria-hidden="true">↗</span>
    </a>
  ));
}
