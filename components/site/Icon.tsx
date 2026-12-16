import type { SVGProps } from 'react';
import { readerIcons } from '@/lib/reader-icons';
export default function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={readerIcons[name] || readerIcons.arrow} />
    </svg>
  );
}
