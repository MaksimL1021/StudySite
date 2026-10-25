import styles from './InfoTip.module.css';

/**
 * Small «?»-in-a-circle affordance with a popup that appears on hover AND on
 * keyboard focus (accessible — the trigger is a real button; the popup is a
 * `role="tooltip"` sibling shown via `:focus-within`/`:hover`). Used for the
 * год-курс «доступ к интенсиву» нюанс (разовая vs помесячная оплата).
 */
export function InfoTip({
  label,
  children,
  size = 'md',
}: {
  label: string;
  children: string;
  /** `sm` — компактный «?» (не так выделяется в мелком тексте, напр. линейка плана). */
  size?: 'sm' | 'md';
}) {
  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={`${styles.trigger}${size === 'sm' ? ` ${styles.triggerSm}` : ''}`}
        aria-label={label}
      >
        <svg className={styles.glyph} viewBox="0 0 16 16" aria-hidden="true">
          <text x="8" y="8" textAnchor="middle" dominantBaseline="central">
            ?
          </text>
        </svg>
      </button>
      <span role="tooltip" className={styles.tip}>
        {children}
      </span>
    </span>
  );
}
