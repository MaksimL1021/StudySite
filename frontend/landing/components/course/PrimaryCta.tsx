'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/lib/auth';
import { formatPrice, type BuyState, type Course } from '@/lib/courses';
import { usePurchase } from '@/lib/use-purchase';
import type { PaymentKind } from '@/lib/types';

import styles from './PrimaryCta.module.css';

/**
 * The page's single primary action. ONE intent per state, repeated identically
 * across hero / pricing / final CTA (no synonyms). Buying is a two-tap mock: tap
 * «Купить» → inline confirm «Оформить за N ₽» → the payment service records the
 * purchase and grants access, and the page flips to the owner state. Not signed
 * in → the first tap sends the user to /login.
 */
export function PrimaryCta({
  course,
  state,
  kind = 'full',
  className = '',
  variant = 'primary',
}: {
  course: Course;
  state: BuyState;
  /** Which tariff this button buys (flagship: full vs monthly). */
  kind?: PaymentKind;
  className?: string;
  /** 'bare' skips the colour class so the caller can theme it (e.g. the pricing swap). */
  variant?: 'primary' | 'white' | 'bare';
}) {
  const { isAuthed } = useAuth();
  const router = useRouter();
  const { buy, busy, error } = usePurchase();
  const [confirming, setConfirming] = useState(false);

  const color = variant === 'bare' ? '' : `btn-${variant}`;
  const cls = `btn ${color} ${className}`.replace(/\s+/g, ' ').trim();

  if (state === 'soon') {
    return (
      <button type="button" className={cls} disabled>
        Купить
      </button>
    );
  }

  if (state === 'owner') {
    // Владелец продолжает в самом курсе — на стартовый экран «План».
    return (
      <a href={`/learn/${course.id}`} className={cls}>
        Продолжить
      </a>
    );
  }

  const amount =
    kind === 'installment' ? (course.priceInstallment ?? course.priceFull) : course.priceFull;
  const busyThis = busy === `${course.id}:${kind}`;

  const onFirstTap = () => {
    if (!isAuthed) {
      router.push('/login');
      return;
    }
    setConfirming(true);
  };

  return (
    <span className={styles.wrap}>
      {confirming ? (
        <button
          type="button"
          className={cls}
          onClick={() => buy(course.id, kind)}
          disabled={busyThis}
        >
          {busyThis ? 'Оформляем…' : `Оформить за ${formatPrice(amount)}`}
        </button>
      ) : (
        <button type="button" className={cls} onClick={onFirstTap}>
          Купить
        </button>
      )}
      {error !== null && <span className={styles.error}>{error}</span>}
    </span>
  );
}
