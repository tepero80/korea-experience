import { ReadingText } from '@/components/localized/Reading';
import type { MediaCredit } from '@/lib/content-types';
export default function PhotoCredit({ credit }: { credit?: MediaCredit }) {
  if (!credit) return null;
  return (
    <div className="photo-credit">
      <ReadingText
        name={
          credit.kind === 'video-still'
            ? 'still'
            : credit.kind === 'illustration'
              ? 'illustration'
              : 'photo'
        }
      />
      : {credit.author || <ReadingText name="source" />}
      {credit.sourceUrl ? (
        <>
          {' '}
          ·{' '}
          <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">
            {credit.sourceLabel || <ReadingText name="original" />}
          </a>
        </>
      ) : null}
      {credit.licenseUrl ? (
        <>
          {' '}
          ·{' '}
          <a href={credit.licenseUrl} target="_blank" rel="license noopener noreferrer">
            {credit.license}
          </a>
        </>
      ) : null}
      {credit.note ? (
        <details>
          <summary>
            <ReadingText name="photoDetail" />
          </summary>
          <p>{credit.note}</p>
        </details>
      ) : null}
    </div>
  );
}
