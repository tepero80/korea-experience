import type { Metadata } from 'next';
import { EditionLink } from '@/components/localized/Edition';
import Icon from '@/components/site/Icon';
import { GUIDE_FEED_TYPES, SITE_CONFIG } from '@/lib/constants';
import PrintKit from './PrintKit';
import styles from './advertise.module.css';

const title = 'Advertise with Korea Experience';
const description =
  'Explore labeled sponsorships in independent English travel guides to South Korea. See sample copy, print the media kit and request a proposal.';
const canonical = SITE_CONFIG.url + '/advertise';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical, types: GUIDE_FEED_TYPES },
  openGraph: { title, description, type: 'website', siteName: SITE_CONFIG.name, url: canonical },
  twitter: { card: 'summary', title, description },
};

const formats = [
  {
    name: 'Category sponsorship',
    fit: 'A luggage service could show its hotel coverage across selected airport transport guides.',
    guide: 'Incheon Airport to your hotel',
    slug: 'airport-limousine-bus-vs-arex-express-train',
  },
  {
    name: 'Guide bundle',
    fit: 'A hotel group could explain room options across guides to choosing a base and booking a family stay.',
    guide: 'Where to stay in Seoul',
    slug: 'seoul-neighborhood-chooser-for-first-time-visitors-where-to-stay-by-trip-style',
  },
  {
    name: 'Seasonal or regional placement',
    fit: 'An evening tour operator could share departure times on Gyeongju guides during its operating season.',
    guide: 'Gyeongju at night',
    slug: 'gyeongju-donggung-wolji-woljeonggyo-evening-walk',
  },
];

const brief = [
  'Hello Korea Experience,',
  'Please suggest a guide list and quote for our campaign.',
  'Brand and website',
  'Traveler decision and destination',
  'Dates',
  'Guides or preferred format',
  'Landing page and desired action',
  'Budget range (optional)',
].join('\r\n\r\n');
const email = `mailto:${SITE_CONFIG.email}?subject=Korea%20Experience%20sponsorship&body=${encodeURIComponent(brief)}`;

export default function Advertise() {
  return (
    <div className={`wrap editorial-travel-surface ${styles.kit}`}>
      <header className={styles.opening}>
        <div>
          <p className="eyebrow">
            <img
              alt=""
              src="/brand/postage-small.webp"
              className={styles.postage}
              width={270}
              height={186}
            />
            <span className="tiny-line" /> Media kit · English travel guides
          </p>
          <h1>
            Advertise with <em>Korea Experience</em>
          </h1>
          <p>
            When travelers compare the train and bus from Incheon Airport, they may also need a way
            to move their bags. Sponsor a guide with one useful next step for that trip.
          </p>
          <div className={`no-print ${styles.actions}`}>
            <a className="button button-dark" href={email}>
              Request a proposal <Icon name="arrow" />
            </a>
            <PrintKit />
          </div>
        </div>
        <figure className={styles.sample}>
          <figcaption>Placement example · Incheon Airport guide</figcaption>
          <div>
            <strong>Sponsored by [your brand]</strong>
            <p className={styles.headline}>Can your bags go straight to your hotel?</p>
            <p>Look up your hotel and check the airport pickup deadline before you book.</p>
            <p className={styles.cta}>Sample link · Check hotel coverage</p>
          </div>
        </figure>
      </header>

      <section className={styles.formats}>
        <h2>Choose where your message fits</h2>
        <p>
          We match campaigns to guide topics, destinations and dates. We don’t target individual
          readers. Explore these guides as examples of the editorial setting.
        </p>
        <ol>
          {formats.map(({ name, fit, guide, slug }, index) => (
            <li key={slug}>
              <span aria-hidden="true">0{index + 1}</span>
              <h3>{name}</h3>
              <p>{fit}</p>
              <EditionLink className="text-link" href={`/blog/${slug}`}>
                {guide} <Icon name="next" />
              </EditionLink>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.terms}>
        <section>
          <h2>What you receive</h2>
          <p>
            We agree on guide URLs, dates and a fee in writing. You review a proof with your name,
            headline, short message and one paid link. The placement follows “Continue planning”
            below the article on selected long-form English guides.
          </p>
          <p>
            At close, we provide dated screenshots. We can’t guarantee views, clicks or bookings.
          </p>
        </section>
        <section>
          <h2>What stays independent</h2>
          <p>
            Every placement names its sponsor. Our editors retain control of recommendations,
            rankings and corrections. We don’t sell reviews, member data or space in planning tools
            or community discussions.
          </p>
          <EditionLink className="text-link" href="/editorial-policy">
            Read our editorial standards <Icon name="next" />
          </EditionLink>
        </section>
      </div>

      <section className={styles.contact}>
        <div>
          <h2>Send a campaign brief</h2>
          <p>
            Include your brand, the traveler’s decision, destination, dates, preferred guides and
            landing page. We’ll check availability and suggest a scope and quote.
          </p>
        </div>
        <div>
          <a href={email}>{SITE_CONFIG.email}</a>
          <p className={styles.printUrl}>{SITE_CONFIG.domain}/advertise</p>
        </div>
      </section>
    </div>
  );
}
