'use client';

import { useEffect, useState } from 'react';

import styles from './ScrollHint.module.css';

export function ScrollHint() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onScroll = () => setHidden(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToWhy = () => {
    const target = document.getElementById('why');
    if (!target) return;

    const headerOffset = 74;
    const to = target.getBoundingClientRect().top + window.scrollY - headerOffset;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      window.scrollTo(0, to);
      return;
    }

    const from = window.scrollY;
    const distance = to - from;
    const duration = 950;
    const start = performance.now();
    // easeInOutCubic — slow start/end, gentle through the middle
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      window.scrollTo(0, from + distance * ease(progress));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  return (
    <button
      type="button"
      className={`${styles.hint} ${hidden ? styles.hidden : ''}`}
      onClick={scrollToWhy}
      aria-label="Листать к разделу «Коротко о главном»"
    >
      <svg width="26" height="15" viewBox="0 0 26 15" fill="none" aria-hidden="true">
        <path
          d="M2 2 L13 13 L24 2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
