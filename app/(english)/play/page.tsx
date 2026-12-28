import { guideCollectionMetadata } from '@/lib/seo';
import Play from './Play';
import css from './deck.module.css';

export const metadata = guideCollectionMetadata(
  'Play Korea · 300 quick challenges',
  'Three choices make your card. Find your K-pop style, try a Hangul puzzle or see how you and a friend play together.',
  '/play',
);

export default function PlayPage() {
  return (
    <div className={'wrap ' + css.page}>
      <header className={css.header}>
        <div>
          <p className={css.kicker}>Seoul · The postcard collection</p>
          <h1>
            Play <em>Korea</em>
          </h1>
        </div>
        <img src="/brand/postage.webp" width="150" height="103" alt="" />
      </header>
      <Play />
      <noscript>
        Turn on JavaScript to play a round or <a href="/tools">browse our travel tools</a>.
      </noscript>
    </div>
  );
}
