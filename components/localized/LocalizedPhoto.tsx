import { uiCopy } from '@/data/localization/ui';
import { type LocalizedLocale } from '@/lib/i18n';
import { type EditorialMedia } from '@/lib/media';
import styles from './Localized.module.css';

export function LocalizedImage({
  photo,
  alt = '',
  lang,
  sizes,
  className,
  prominent = false,
}: {
  photo: EditorialMedia;
  alt?: string;
  lang?: 'en';
  sizes: string;
  className?: string;
  prominent?: boolean;
}) {
  return (
    <img
      className={className}
      src={photo.src}
      srcSet={photo.srcSet}
      width={photo.width}
      height={photo.height}
      alt={alt}
      lang={lang}
      sizes={sizes}
      style={{ objectPosition: photo.focal }}
      loading={prominent ? undefined : 'lazy'}
      decoding={prominent ? undefined : 'async'}
      fetchPriority={prominent ? 'high' : undefined}
    />
  );
}

export function LocalizedPhotoCredit({
  photo,
  locale,
}: {
  photo: EditorialMedia;
  locale: LocalizedLocale;
}) {
  const { sourceUrl, licenseUrl, license, author } = photo.credit;
  const label = uiCopy[locale].photoCredit;
  return (
    <span>
      {sourceUrl ? (
        <a className={styles.photoCredit} href={sourceUrl}>
          {label}
          {author ? ` · ${author}` : ''}
        </a>
      ) : (
        label
      )}
      {license && (
        <>
          {' '}
          ·{' '}
          {licenseUrl ? (
            <a className={styles.photoCredit} href={licenseUrl}>
              {license}
            </a>
          ) : (
            license
          )}
        </>
      )}
    </span>
  );
}
