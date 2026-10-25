import type { ReactNode } from 'react';

import styles from './SectionHead.module.css';

/**
 * ШАД-style section heading — large, tight, with the signature green underline
 * accent sitting just below the text (text-width, not full-width). `underline={false}`
 * drops the accent (used for the single-tariff «Разовая» pricing block).
 */
export function SectionHead({
  children,
  className,
  underline = true,
}: {
  children: ReactNode;
  className?: string;
  underline?: boolean;
}) {
  return (
    <h2 className={`${styles.head} ${underline ? '' : styles.bare} ${className ?? ''}`.trim()}>
      {children}
    </h2>
  );
}
