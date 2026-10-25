import styles from './KompegeBar.module.css';

/** Официальные варианты решаются на КЕГЭ: у нас на странице только разбор. */
const KOMPEGE_URL = 'https://kompege.ru/archive';
const KOMPEGE_TEXT = 'Решать вариант на КЕГЭ';

/**
 * Длинная плашка-ссылка под видео на странице варианта: уводит на источник, где
 * ученик и решает сам вариант. Единственное действие страницы кроме просмотра
 * разбора, поэтому плашка одна, во всю ширину и в одну строку.
 *
 * По умолчанию это КЕГЭ (официальные варианты). Вариантам из других источников
 * (Яндекс) передают свой адрес и свою надпись: плашка одна на все страницы
 * варианта, меняется только назначение.
 *
 * Кликабельна вся плашка (ссылка это сам блок), стрелка справа декоративная.
 */
export function KompegeBar({
  href = KOMPEGE_URL,
  text = KOMPEGE_TEXT,
}: {
  href?: string;
  text?: string;
}) {
  // Адрес назначения подписью у стрелки: домен, а не название, иначе подпись
  // повторяет надпись слева и ничего не добавляет.
  const host = hostOf(href);

  return (
    <a
      className={styles.bar}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${text}, ${host} (откроется в новой вкладке)`}
    >
      <span className={styles.text}>{text}</span>
      <span className={styles.side} aria-hidden="true">
        <span className={styles.host}>{host}</span>
        <span className={styles.arrow}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M5 12h13M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
    </a>
  );
}

/** Домен ссылки без `www`. Адреса вариантов приходят из данных, поэтому
 *  нераспознанный адрес не должен ронять страницу. */
function hostOf(href: string): string {
  try {
    return new URL(href).host.replace(/^www\./, '');
  } catch {
    return href;
  }
}
