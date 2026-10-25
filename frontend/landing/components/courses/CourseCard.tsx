import Link from 'next/link';

import { hasInstallment, type CardState, type Course } from '@/lib/courses';

import styles from './CourseCard.module.css';
import { CourseMorphArt } from './CourseMorphArt';
import { courseShape } from './morphShapes';

interface CourseCardProps {
  course: Course;
  /** Card state for the current user — единственный вход состояния доступа на карточку. */
  state: CardState;
}

/** Подпись доступа в зоне под описанием — только у владельца. */
function accessLabel(course: Course, state: CardState): string | null {
  if (state === 'active') {
    // Разовая оплата открывает доступ ровно до даты закрытия курса.
    const until = course.accessUntil ?? course.closesAt;
    return until === undefined ? null : `Доступен до ${until}`;
  }
  if (state === 'expired') return 'Доступ истёк';
  return null;
}

export function CourseCard({ course, state }: CourseCardProps) {
  const label = accessLabel(course, state);

  return (
    <article className={`${styles.card} morph-host`}>
      {/* Невидимая ссылка-оверлей на всю карточку: клик по любому месту блока ведёт
          на страницу курса. Отдельный элемент (не .btn), чтобы transform у :active
          кнопок не сбивал его containing block. Кнопки подняты над ним (.action). */}
      <Link
        href={`/courses/${course.id}`}
        className={styles.cardLink}
        aria-label={`Подробнее: ${course.title}`}
        tabIndex={-1}
      />
      <span className={styles.strip} aria-hidden="true" />
      <h3 className={styles.title}>{course.title}</h3>
      <span className={styles.year}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.yearIcon}>
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 3v3m10-3v3M4 8.5h16M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5Z"
          />
        </svg>
        2026/2027
      </span>
      <p className={styles.desc}>{course.desc}</p>

      <div className={styles.band}>
        {label !== null && <span className={styles.access}>{label}</span>}
        <CourseMorphArt
          pattern={course.pattern}
          shape={courseShape(course.id)}
          className={styles.bandArt}
        />
      </div>

      {/* Цену на карточке не показываем (решение 03.07) — подвал только из кнопок. */}
      {/* Слева всегда зелёная «Подробнее»; справа контурное действие: «Перейти» у владельца,
          «Купить» у остальных (у «Скоро» — неактивная). Решение 03.07. */}
      <div className={styles.foot}>
        <div className={styles.actions}>
          {/* «Подробнее» растянута на всю карточку (::after), клик по любому месту
              блока ведёт на страницу курса. Остальные кнопки подняты над оверлеем. */}
          <Link
            href={`/courses/${course.id}`}
            className={`btn btn-primary btn-sm ${styles.action}`}
          >
            Подробнее
          </Link>
          {state === 'active' ? (
            // Владелец заходит внутрь курса, на стартовый экран «План».
            <Link
              href={`/learn/${course.id}`}
              className={`btn btn-outline btn-sm ${styles.action}`}
            >
              Перейти
            </Link>
          ) : state === 'soon' ? (
            <button type="button" className={`btn btn-outline btn-sm ${styles.action}`} disabled>
              Купить
            </button>
          ) : (
            // Покупка/продление оформляется на странице курса (блок тарифов).
            // Истёкший доступ к помесячному флагману → «Продлить»; иначе «Купить».
            <Link
              href={`/courses/${course.id}`}
              className={`btn btn-outline btn-sm ${styles.action}`}
            >
              {state === 'expired' && hasInstallment(course) ? 'Продлить' : 'Купить'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
