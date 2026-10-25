'use client';

import styles from './NumberScreen.module.css';

/**
 * Ручная отметка «пройдено»: подпись слева, коробка с «рисующейся» галочкой
 * справа, кликабелен весь блок. Вынесена из `WorkMedia` без изменений (те же
 * классы), чтобы её можно было поставить и на страницу без плеера: у варианта
 * без разбора отмечать пройденное всё равно нужно.
 *
 * Подпись — утверждение, которое подтверждают галочкой, и от состояния она не
 * меняется: отмечено или нет, видно по самой галочке и заливке блока.
 */
export function WorkDone({
  label,
  isDone,
  onToggle,
}: {
  label: string;
  isDone: boolean;
  onToggle: () => void;
}) {
  return (
    <label className={`${styles.doneRow}${isDone ? ` ${styles.doneRowOn}` : ''}`}>
      <input type="checkbox" checked={isDone} onChange={onToggle} aria-label={label} />
      <span className={styles.doneText}>{label}</span>
      <span className={styles.doneBox} aria-hidden="true">
        <svg className={styles.checkTick} viewBox="0 0 24 24" fill="none">
          <path
            className={styles.checkPath}
            pathLength={1}
            d="M6 12.5 L10 16.5 L18 7.5"
            stroke="#fff"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}
