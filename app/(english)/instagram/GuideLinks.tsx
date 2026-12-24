'use client';

import { useEffect, useState } from 'react';
import { analyticsZone } from '@/lib/reporting-date';
import { instagramGuides } from '@/lib/social-instagram';
import styles from './links.module.css';

type Guide = {
  href: string;
  title: string;
  tip?: string;
  day: string;
  expires: string;
  image: string;
  credit: string;
};

const cardDate = new Intl.DateTimeFormat('en-US', {
  timeZone: analyticsZone,
  dateStyle: 'medium',
});

export default function GuideLinks({ links }: { links: Guide[] }) {
  const [active, setActive] = useState<Guide[]>([]);
  useEffect(() => {
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      const { active, nextChange } = instagramGuides(links, now);
      setActive(active);
      // A distant expiry can exceed the browser's maximum timer delay.
      if (Number.isFinite(nextChange))
        timer = window.setTimeout(update, Math.min(nextChange - now, 86_400_000));
    };
    update();
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pageshow', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [links]);

  if (!active.length) return null;
  return (
    <ul className={styles.list}>
      {active.map((item) => (
        <li key={item.href}>
          <a
            className={styles.guide}
            href={item.href}
            aria-label={item.title}
            aria-describedby={`date-${item.day}` + (item.tip ? ` tip-${item.day}` : '')}
          >
            <img alt="" src={item.image} width={80} height={80} />
            <span className={styles.details}>
              <time id={'date-' + item.day} dateTime={item.day}>
                {cardDate.format(new Date(item.day))} · KST
              </time>
              <strong>{item.title}</strong>
              {item.tip && <span id={'tip-' + item.day}>{item.tip}</span>}
              <span className={styles.action} aria-hidden="true">
                Read guide →
              </span>
            </span>
          </a>
          <a
            className={styles.credit}
            href={'/image-credits#' + item.credit}
            aria-label={'Photo credit for ' + item.title}
          >
            Photo credit
          </a>
        </li>
      ))}
    </ul>
  );
}
