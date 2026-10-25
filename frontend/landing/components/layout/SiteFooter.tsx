'use client';

import { usePathname } from 'next/navigation';

import { Footer } from './Footer';

/**
 * Per design, the footer (= Контакты) appears ONLY on the home page; every other
 * route omits it. "Контакты" in the header links to /#footer, which scrolls there
 * on home. Kept as a sibling of <main> so the footer stays out of the main region.
 */
export function SiteFooter() {
  return usePathname() === '/' ? <Footer /> : null;
}
