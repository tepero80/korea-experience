'use client';

import { useEffect, useState } from 'react';
import { analyticsZone, localDate } from '@/lib/reporting-date';
import styles from './links.module.css';

type Guide = {
  href: string;
  title: string;
  day: string;
  expires: string;
  image: string;
  credit: string;
};

export default function GuideLinks({ links }: { links: Guide[] }) {
  const [today, setToday] = useState('');
  useEffect(() => {
    const update = () => setToday(localDate(new Date(), analyticsZone));
    update();
    window.addEventListener('pageshow', update);
    return () => window.removeEventListener('pageshow', update);
  }, []);
  const active = links.filter((item) => item.day <= today && today <= item.expires);
  if (!active.length) return null;
  return (
    <ul className={styles.list}>
      {active.map((item) => (
        <li key={item.href}>
          <a href={item.href}>
            <img alt="" src={item.image} width={80} height={80} />
            <strong>{item.title}</strong>
            <span aria-hidden="true">→</span>
          </a>
          <a href={'/image-credits#' + item.credit} aria-label={'Photo credit for ' + item.title}>
            Photo credit
          </a>
        </li>
      ))}
    </ul>
  );
}
