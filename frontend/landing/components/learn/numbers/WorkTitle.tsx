import styles from './NumberScreen.module.css';

/**
 * Заголовок под плеером разбора (проп `title` у `WorkMedia`): крупный зелёный
 * акцент слева, тонкая вертикальная линия, справа жирно заголовок и под ним
 * подпись. Один на все видео курса, чтобы они выглядели одинаково: у работы
 * акцент это цифра номера, у варианта учебный год, у информационного блока
 * маршрута акцента нет, только его название.
 *
 * Акцент скрыт от скринридера, вместо него в начале заголовка звучит `spoken`
 * («№7. », «2026/2027. »).
 */
export function WorkTitle({
  accent,
  spoken,
  name,
  sub,
  wide = false,
}: {
  accent?: string;
  spoken?: string;
  name: string;
  sub?: string;
  /** Акцент длинный (год «2025/2026»): на телефоне название встаёт под ним. */
  wide?: boolean;
}) {
  return (
    <>
      {accent && (
        <>
          <span
            className={`${styles.wtNum}${wide ? ` ${styles.wtNumWide}` : ''}`}
            aria-hidden="true"
          >
            {accent}
          </span>
          <span className={styles.wtRule} aria-hidden="true" />
        </>
      )}
      <hgroup className={styles.wtText}>
        <h1 className={styles.wtName}>
          {spoken && <span className="sr-only">{spoken}</span>}
          {name}
        </h1>
        {sub && <p className={styles.wtSub}>{sub}</p>}
      </hgroup>
    </>
  );
}
