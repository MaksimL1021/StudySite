import Link from 'next/link';

import { Reveal } from '@/components/common/Reveal';
import { CourseMorphArt } from '@/components/courses/CourseMorphArt';
import { courseShape } from '@/components/courses/morphShapes';
import { COURSE_CONTENT, type CourseContent } from '@/lib/courses';

import styles from './Cta.module.css';

/** Curated teaser: a spread of distinct programmes (and patterns) to peek at;
 * the rest of the catalogue stays behind the "ещё N курсов" doorway. */
const FEATURED_IDS = ['ege-full-2027', 'ege-part2-2027', 'ege-intensive-2027'];

/** Russian count plural: 1 курс · 2 курса · 5 курсов. */
function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function Cta() {
  const featured = FEATURED_IDS.map((id) =>
    COURSE_CONTENT.find((course) => course.id === id),
  ).filter((course): course is CourseContent => course !== undefined);
  const rest = COURSE_CONTENT.length - featured.length;

  return (
    <section className={styles.cta}>
      <Reveal className="container">
        <div className={styles.grid}>
          <div className={styles.pitch}>
            <h2 className={styles.title}>
              <span className={styles.accent}>Ближе</span> к делу
            </h2>
            <p className={styles.lead}>
              Здесь программы под разные цели и сроки: от подготовки с нуля до интенсива перед
              экзаменом. Выбери свою.
            </p>
            <Link href="/courses" className="btn btn-primary btn-lg">
              Смотреть все курсы
            </Link>
          </div>

          <div className={styles.teaser}>
            <ul className={styles.list}>
              {featured.map((course) => {
                const shape = courseShape(course.id);
                return (
                  <li key={course.id}>
                    <Link href={`/courses/${course.id}`} className={`${styles.row} morph-host`}>
                      <span className={styles.art}>
                        <CourseMorphArt
                          pattern={course.pattern}
                          shape={shape}
                          className={styles.morphArt}
                        />
                      </span>
                      <span className={styles.rowText}>
                        <span className={styles.rowTitle}>{course.title}</span>
                      </span>
                      <span className={styles.arrow} aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {rest > 0 && (
              <Link href="/courses" className={styles.more}>
                и ещё {rest} {plural(rest, 'курс', 'курса', 'курсов')} в каталоге
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
