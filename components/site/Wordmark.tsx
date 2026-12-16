import { SITE_CONFIG } from '@/lib/constants';

export default function Wordmark() {
  return (
    <>
      <img src="/brand/stamp-small.webp" className="brand-stamp" width="42" height="56" alt="" />
      <span lang="en">{SITE_CONFIG.name}</span>
    </>
  );
}
