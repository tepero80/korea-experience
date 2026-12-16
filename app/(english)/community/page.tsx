import { EditionLink } from '@/components/localized/Edition';

export const metadata = {
  title: 'Account service unavailable',
  robots: { index: false, follow: true },
};

// The live account service owns this URL. This static recovery page never initiates a request.
export default function CommunityFallback() {
  return (
    <div className="wrap document-page">
      <h1 className="section-title">This service is unavailable.</h1>
      <p>You can still read the guides and open the collection saved in this browser.</p>
      <div className="button-row">
        <EditionLink className="button" href="/saved">
          Saved guides
        </EditionLink>
        <EditionLink className="button button-light" href="/blog">
          Browse all guides
        </EditionLink>
      </div>
    </div>
  );
}
