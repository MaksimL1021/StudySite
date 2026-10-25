import type { ReactNode } from 'react';

import { Reveal } from '@/components/common/Reveal';

import type { Benefit, CourseContent } from '@/lib/courses';

import { DashedRing, TaskLattice } from './accents';
import { InfoTip } from './InfoTip';
import { SectionHead } from './SectionHead';
import styles from './CourseBenefits.module.css';

/**
 * Render a string with optional inline decorations: an emphasised word (wrapped
 * by `wrapEm`) and a «?» tip spliced right after `tipWord`. Both may target the
 * same word (e.g. «Бесплатный»); built by cutting the raw string at the relevant
 * offsets so they coincide cleanly. Shared by the heading and the description.
 */
function renderRich(
  text: string,
  opts: {
    emWord?: string;
    wrapEm?: (slice: string, key: string) => ReactNode;
    tipWord?: string;
    tip?: string;
  },
): ReactNode {
  const { emWord, wrapEm, tipWord, tip } = opts;
  const s0 = emWord ? text.indexOf(emWord) : -1;
  const s1 = s0 >= 0 ? s0 + emWord!.length : -1;
  const tipAt = tip && tipWord ? text.indexOf(tipWord) : -1;
  const tipOffset = tipAt >= 0 ? tipAt + tipWord!.length : -1;

  const bounds = [...new Set([0, text.length, s0, s1, tipOffset].filter((n) => n >= 0))].sort(
    (a, b) => a - b,
  );

  const out: ReactNode[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i];
    const b = bounds[i + 1];
    const slice = text.slice(a, b);
    if (slice) {
      const em = s0 >= 0 && a >= s0 && b <= s1 && wrapEm;
      out.push(em ? wrapEm(slice, `e${a}`) : slice);
    }
    if (b === tipOffset) {
      out.push(
        <InfoTip key={`t${b}`} label={`Подробнее: ${tipWord}`}>
          {tip!}
        </InfoTip>,
      );
    }
  }
  return <>{out}</>;
}

/** Heading with an optional green accent word and a «?» tip inside the label. */
function renderLabel(item: Benefit): ReactNode {
  return renderRich(item.label, {
    emWord: item.labelAccent,
    wrapEm: (slice, key) => (
      <span key={key} className={styles.accentWord}>
        {slice}
      </span>
    ),
    tipWord: item.labelTipAfter,
    tip: item.tip,
  });
}

/** Description with an optional bold word and a «?» tip inside the body text. */
function renderDesc(item: Benefit): ReactNode {
  return renderRich(item.text, {
    emWord: item.strong,
    wrapEm: (slice, key) => (
      <strong key={key} className={styles.em}>
        {slice}
      </strong>
    ),
    tipWord: item.tipAfter,
    tip: item.tip,
  });
}

/**
 * «Что получишь» — the course page's main editorial block (after the video). Since
 * «как проходит» now lives only on Главная, the course page's job is to sell the
 * outcome: a handful of strong benefit points in the ШАД «Что получат участники»
 * style — a left-margin geom accent, then points on thin green hairlines.
 */
export function CourseBenefits({ items, course }: { items: Benefit[]; course?: CourseContent }) {
  // «Вторая часть» — left accent «search lattice»; интенсив — перекрашенная в зелёный
  // «воронка» (каркас-гиперболоид, картинка); everyone else the DashedRing.
  const isIntensive = course?.id === 'ege-intensive-2027';
  const Accent = course?.id === 'ege-part2-2027' ? TaskLattice : DashedRing;
  return (
    <section className={styles.benefits}>
      <Reveal className="container">
        <SectionHead>Что получишь</SectionHead>

        <div className={styles.body}>
          <div className={styles.accentCol}>
            {isIntensive ? (
              <img
                className={styles.accentImg}
                src="/courses/intensive-coil-dark.webp"
                alt=""
                aria-hidden="true"
              />
            ) : (
              <Accent className={styles.accent} />
            )}
          </div>

          <ul className={styles.grid}>
            {items.map((item, i) => (
              <li key={item.label}>
                <div className={styles.label}>
                  <span className={styles.num}>{String(i).padStart(2, '0')}</span>
                  {renderLabel(item)}
                </div>
                <p className={styles.desc}>{renderDesc(item)}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
