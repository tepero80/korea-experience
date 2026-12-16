import type { Metadata } from 'next';
import media from '@/data/media.json';
import PhotoCredit from '@/components/site/PhotoCredit';
import type { MediaCredit } from '@/lib/content-types';
export const metadata: Metadata = {
  title: 'Photography & image credits',
  description: 'Photograph sources, authors, licenses and adaptations used by Korea Experience.',
  alternates: { canonical: 'https://koreaexperience.com/image-credits' },
};
export default function Credits() {
  return (
    <div className="wrap document-page">
      <p className="eyebrow">The images behind the guides</p>
      <h1 className="section-title">Photography & image credits</h1>
      <p>
        Photographs, video stills and original illustrations are identified individually below.
        Historical scenes illustrate places, not current opening conditions, crowds or bookable
        services. Illustrations explain a process or example rather than document an actual
        facility. Image licenses do not automatically grant rights in depicted people or brands.
      </p>
      <p>
        Social preview cards use the corresponding guide image and identify its author and
        license. Cards adapted from share-alike photographs follow that license. Follow the original
        source and license links below when reusing them. Downloadable trip cards are created
        in your browser.
      </p>
      <section className="credit-entry" id="postage-stamp">
        <h2>The Korea Experience stamp and map</h2>
        <img src="/brand/stamp.webp" alt="An illustrated magpie on a pine branch beneath a red and blue Taegeuk" width="129" height="172" />
        <p>
          Our souvenir stamp is an illustration created with OpenAI ImageGen. The illustrated
          destination map uses public-domain boundaries from{' '}
          <a href="https://www.naturalearthdata.com/about/terms-of-use/" rel="noreferrer">Natural Earth</a>.
          City markers show approximate locations. Use each guide’s directions to find an entrance.
        </p>
      </section>
      {(media as { id: string; src: string; alt: string; credit: MediaCredit }[]).map((m) => (
        <section key={m.id} id={m.id} className="credit-entry">
          <h2>{m.alt}</h2>
          <img src={m.src} alt={m.alt} width="600" height="400" loading="lazy" />
          <PhotoCredit credit={m.credit} />
        </section>
      ))}
    </div>
  );
}
