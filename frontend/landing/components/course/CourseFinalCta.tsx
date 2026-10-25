import { Reveal } from '@/components/common/Reveal';
import type { BuyState, Course } from '@/lib/courses';

import { PrimaryCta } from './PrimaryCta';
import styles from './CourseFinalCta.module.css';

/**
 * Final CTA — a calm repeat of the single primary action, styled like the home
 * page's CTA (centered, generous air, heading + supporting line + button). This
 * is the only place the purchase button lives below the fold (tariffs are pure
 * price витрина). Same intent/label as the page's action; no synonyms.
 */
export function CourseFinalCta({ course, state }: { course: Course; state: BuyState }) {
  const heading =
    state === 'owner'
      ? 'Ты уже на курсе.'
      : state === 'soon'
        ? 'Курс скоро откроется.'
        : 'Начни подготовку.';
  const sub =
    state === 'owner'
      ? 'Возвращайся и продолжай с того места, где остановился.'
      : state === 'soon'
        ? 'Следи за обновлениями, открытие уже совсем близко.'
        : 'Посмотри, как всё устроено, и реши, это твой курс.';

  return (
    <section className={styles.cta}>
      <Reveal className="container">
        <h2 className={styles.title}>{heading}</h2>
        <p className={styles.sub}>{sub}</p>
        <PrimaryCta course={course} kind="full" state={state} className="btn-lg" />
        {state === 'soon' && <p className={styles.soonNote}>Скоро открытие</p>}
      </Reveal>
    </section>
  );
}
