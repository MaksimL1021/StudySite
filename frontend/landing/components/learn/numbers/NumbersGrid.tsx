'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';

import { courseHasNumber } from '@/lib/course-profile';
import { CARDS, progressPct } from '@/lib/numbers-data';
import { useNumberStats } from '@/lib/number-stats';

import { NumberArt } from './NumberArt';
import styles from './NumbersGrid.module.css';

/**
 * Сетка номеров — стартовый экран раздела «Номера» (Confluence «Под ключ · Сетка
 * номеров»). 27 номеров ЕГЭ, где 19–21 схлопнуты в одну карточку → 25 карточек,
 * по 4 в ряд с небольшим зазором. Карточка-прямоугольник: сверху номер слева и
 * тематический рисунок под номер справа, ниже тема, снизу во всю ширину статистика
 * по граням (КР/Повт/ДЗ/NEW строками: полоса заполнения + счётчик работ solved/total
 * справа). Карточка — только переход внутрь номера, контента сама не раскрывает.
 *
 * Статистика реальная: `useNumberStats` считает по скелету из сервиса `content`
 * (реальные блоки) и отметкам «пройдено» (namespace `works`, id `<номер>:<слаг>`) —
 * те же отметки, что ставит страница номера. Грань без работ (0/0, обычно NEW) — не
 * «пусто», а нечего проходить: полоса рисуется полностью закрашенной, а не пустой.
 */

/** № как маленький префикс + крупная цифра; для 19–21 ведущая «19» крупно, «–21» хвостом. */
function renderNumber(label: string): ReactNode {
  const raw = label.replace('№', '');
  const dash = raw.indexOf('–');
  if (dash > -1) {
    return (
      <>
        <small>№</small>
        {raw.slice(0, dash)}
        <span className={styles.rtail}>{raw.slice(dash)}</span>
      </>
    );
  }
  return (
    <>
      <small>№</small>
      {raw}
    </>
  );
}

export function NumbersGrid({ courseId }: { courseId: string }) {
  const { statsFor, ready } = useNumberStats(courseId);
  // Наведение держим в состоянии, а не на CSS :hover: при клиентской навигации
  // (переход в номер и обратно) роутер пересоздаёт карточку под неподвижным
  // курсором, и браузер трактует это как реальное наведение (:hover не событие,
  // а живой хит-тест) — подсветка "залипает" на случайной карточке до движения
  // мыши. Явные pointer-события применяются только по настоящему enter/leave.
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // Курс ведёт не обязательно по всему кодификатору: вторая часть это только 24–27
  // (см. lib/course-profile). Порядок остаётся общим, по возрастанию номера.
  const cards = CARDS.filter((card) => courseHasNumber(courseId, card.id));
  // Короткий набор (до четырёх номеров) выкладываем квадратом 2 на 2 по центру экрана
  // (.pageFew), а не рядом во всю ширину: ряд из четырёх карточек на пустом экране
  // читается обрезком годовой сетки.
  const few = cards.length > 0 && cards.length <= 4;

  return (
    <div
      className={`${styles.page}${few ? ` ${styles.pageFew}` : ''}`}
      style={
        few ? ({ '--cols': String(Math.min(2, cards.length)) } as React.CSSProperties) : undefined
      }
    >
      <div className="container">
        <nav className={styles.grid} aria-label="Сетка номеров" aria-busy={!ready}>
          {cards.map((card) => (
            <Link
              key={card.id}
              href={`/learn/${courseId}/numbers/${card.id}`}
              className={styles.cell}
              data-hovered={hoveredId === card.id}
              onMouseEnter={() => setHoveredId(card.id)}
              onMouseLeave={() => setHoveredId((id) => (id === card.id ? null : id))}
              aria-label={card.topic ? `${card.label}: ${card.topic}` : card.label}
            >
              <div className={styles.top}>
                <span className={styles.num}>
                  <span className={styles.numInner}>{renderNumber(card.label)}</span>
                </span>
                <NumberArt id={card.id} className={styles.art} />
              </div>

              <span className={styles.topic}>{card.topic}</span>

              <div className={styles.stats}>
                {statsFor(card.id).map((f) => {
                  // Грани без работ (обычно NEW, 0/0) нечего проходить — полоса
                  // рисуется полностью закрашенной, а не пустой «как будто не начато».
                  const pct = f.total === 0 ? 100 : progressPct(f.solved, f.total);
                  return (
                    <span key={f.key} className={styles.stat}>
                      <span className={styles.statLabel}>{f.short}</span>
                      <span className={styles.track}>
                        <span className={styles.trackFill} style={{ width: `${pct}%` }} />
                      </span>
                      <span className={styles.statVal}>
                        {f.solved}/{f.total}
                      </span>
                    </span>
                  );
                })}
              </div>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
