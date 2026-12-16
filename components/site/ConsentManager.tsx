'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readAnalyticsPreference, saveAnalyticsPreference } from '@/lib/analytics';
export default function ConsentManager() {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (location.hostname === 'koreaexperience.com' && !readAnalyticsPreference()) setVisible(true);
    const open = () => setVisible(true);
    window.addEventListener('ke-open-consent', open);
    return () => window.removeEventListener('ke-open-consent', open);
  }, []);
  function choose(value: 'accepted' | 'essential') {
    if (saveAnalyticsPreference(value)) {
      setError('');
      setVisible(false);
    } else {
      setError(
        'Your browser could not save this choice. Google Analytics is off for this page but may resume on reload or on a new page.',
      );
    }
  }
  if (!visible) return null;
  return (
    <aside className="consent-banner no-print" aria-label="Analytics preferences">
      <div>
        <strong>Analytics choices</strong>
        <p>
          Google Analytics receives page views without analytics cookies until you choose.
          Allow cookies to measure how you use the site or choose Essential only to stop Google
          Analytics. <Link href="/privacy">Privacy details</Link>
        </p>
        {error && <p role="status">{error}</p>}
      </div>
      <div>
        <button className="button button-light" onClick={() => choose('essential')}>
          Essential only
        </button>
        <button className="button button-dark" onClick={() => choose('accepted')}>
          Allow analytics
        </button>
        {error && (
          <button className="button button-light" onClick={() => setVisible(false)}>
            Dismiss
          </button>
        )}
      </div>
    </aside>
  );
}
