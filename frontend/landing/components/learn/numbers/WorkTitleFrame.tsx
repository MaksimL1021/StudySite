'use client';

import type { ReactNode } from 'react';

import styles from './NumberScreen.module.css';

/**
 * Рамка «название + отметка „пройдено“». Тумблер как «Параграф прочитан» в Python:
 * подпись постоянная, состояние видно по тумблеру и заливке рамки. Невидимым слоем
 * он растянут на всю рамку, поэтому кликается любое место.
 */
export function WorkTitleFrame({
  title,
  doneLabel,
  isDone,
  onToggleDone,
  className,
}: {
  title: ReactNode;
  doneLabel: string;
  isDone: boolean;
  onToggleDone: () => void;
  className?: string;
}) {
  return (
    <div
      className={`${styles.titleFrame}${isDone ? ` ${styles.titleFrameOn}` : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      <div className={styles.workTitle}>{title}</div>
      <button
        type="button"
        role="switch"
        aria-checked={isDone}
        className={styles.doneSwitch}
        onClick={onToggleDone}
      >
        <span className={styles.doneSwitchLabel}>{doneLabel}</span>
        <span className={styles.doneSwitchTrack} aria-hidden="true">
          <span className={styles.doneSwitchKnob} />
        </span>
      </button>
    </div>
  );
}
