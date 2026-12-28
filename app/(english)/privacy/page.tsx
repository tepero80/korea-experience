import { EditionLink } from '@/components/localized/Edition';
import AdPrivacySettings from '@/components/site/AdPrivacySettings';
export const metadata = {
  title: 'Privacy and cookie choices',
  alternates: { canonical: 'https://koreaexperience.com/privacy' },
};
export default function Privacy() {
  return (
    <div className="wrap document-page">
      <p className="eyebrow">Updated December 17, 2026</p>
      <h1>Privacy and cookie choices</h1>
      <p>
        This page explains the data used by Korea Experience. Contact{' '}
        <a href="mailto:contact@koreaexperience.com">contact@koreaexperience.com</a> about access,
        correction or deletion.
      </p>
      <h2>Reading and local planning</h2>
      <p>
        Cloudflare delivers the site and processes network requests for delivery and security. Saved
        guides and the browser trip board use storage on your device. They are not uploaded
        automatically. Clearing browser data removes those local copies. Do not put passport
        numbers, booking codes or sensitive details into travel notes.
      </p>
      <h2>Visitor measurement</h2>
      <p>
        Cloudflare Web Analytics measures visits, page views and page performance in the browser
        without analytics cookies.{' '}
        <a href="https://developers.cloudflare.com/web-analytics/about/">
          About Cloudflare Web Analytics
        </a>
        .
      </p>
      <p>
        We also use aggregate counts of public pages served by Cloudflare. A page request can
        count even if you leave before the page finishes loading or never choose an analytics
        option. These Cloudflare counts can include repeat visits and bots. We retrieve only totals
        and sampling information, without individual IP addresses, cookies or search terms.
        Your Google Analytics choice does not change these Cloudflare counts.
      </p>
      <p>
        Before you choose, Google Analytics receives limited signals about public page views,
        including the page address and referring site, without reading or writing analytics cookies.
        Google can use these signals to estimate traffic. Choosing Essential only stops further
        Google Analytics measurement. Choosing Allow analytics enables analytics cookies and lets
        us measure actions such as completing a tool or opening a sharing option. Links from our
        social accounts and shared departure cards can identify a public campaign and its source.
        The departure calculator keeps the dates and times you enter on your device. A card or
        text you choose to share includes the times you see in the result. We exclude names,
        emails, private notes and search text from our analytics events.
      </p>
      <p>
        Play Korea creates result cards on your device. The K-pop quiz uses fictional profiles.
        Its invite links and QR codes include a short code for the current lineup. Anyone with
        the link can see those profiles. Your choices and any text you type in the activities
        stay on your device. If you allow analytics, we count actions such as finishing a quiz,
        opening an invite or copying a link without sending the lineup code. The Play Korea
        challenge collection remembers up to 12 recent challenge codes locally. Clear them in
        the collection. A comparison link includes a public challenge code and a play style.
        Anyone with the link can see the style. We measure the challenge code after you allow
        analytics. We exclude your answers and the shared style from those events.
      </p>
      <p>
        You can change the analytics choice using the cookie settings control in the footer. Browser
        privacy controls can also clear stored choices. Preview and development pages do not load
        production advertising or analytics.
      </p>
      <h2>Advertising</h2>
      <AdPrivacySettings />
      <p>
        When advertising is enabled, Google may use cookies or similar technologies for ad delivery,
        measurement, fraud prevention and personalization subject to the consent offered in your
        region. Advertising consent is handled separately from our analytics choice.{' '}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          target="_blank"
          rel="noopener noreferrer"
        >
          How Google uses information from partner sites
        </a>
        .
      </p>
      <h2>Accounts and community, when enabled</h2>
      <p>
        Google sign-in provides the account identifier, verified email and basic profile information
        needed for authentication. Email sign-in sends a short-lived, single-use link using Resend.
        Cloudflare D1 stores the account, sessions, public display name, contributions, reactions,
        saved guides, moderation records and private plans. Authentication secrets and raw sign-in
        links are never public.
      </p>
      <p>
        Posts, replies and updates are reviewed before publication. Your display name appears with
        approved contributions. Private plans remain private until you deliberately create a shared
        link. The preview lets you choose whether to include notes, exact addresses and dates; these
        are excluded by default. Anyone holding the link can read the selected snapshot. Later
        private edits do not change it, and revoking the link disables access. Avoid sharing
        personal information in a public contribution.
      </p>
      <h2>Deletion and retention</h2>
      <p>
        Account deletion removes active sessions, the profile, saved guides, private plans and
        shared links. You can choose to delete contributions or keep reviewed contributions
        anonymously. Moderation history may retain the action and reason without the deleted
        profile. Security counters and delivery budget records are minimized; operational backups
        may retain historical data until their retention period ends. We will not describe a backup
        as instantly erased.
      </p>
      <h2>External services and maps</h2>
      <p>
        Interactive maps load OpenStreetMap tiles only when requested; the tile service receives the
        map requests. External directions, social sharing and source links take you to those
        services and their policies. Downloaded share cards are created in your browser. Pressing
        Share or opening a social sharing window does not publish a post automatically.
      </p>
      <h2>Your questions</h2>
      <p>
        Ask us before posting sensitive information. If a community account control is unavailable,
        use the <EditionLink href="/contact">contact and correction page</EditionLink>. We update this notice when
        the service changes.
      </p>
    </div>
  );
}
