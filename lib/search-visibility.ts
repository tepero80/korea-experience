import type { Metadata } from 'next';

// Next replaces the entire parent robots object when a page sets its own index policy.
export function searchVisibility(index: boolean, follow = true): Metadata['robots'] {
  return {
    index,
    follow,
    googleBot: index
      ? { index, follow, 'max-image-preview': 'large', 'max-snippet': -1 }
      : undefined,
  };
}
