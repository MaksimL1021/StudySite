'use client';

import { CourseCard } from '@/components/courses/CourseCard';
import { accessState, cardState, isClosed, isGoneForUser, type Course } from '@/lib/courses';
import { useCourses } from '@/lib/use-courses';

import styles from './Courses.module.css';

/**
 * Каталог курсов (спека «Каталог курсов — описание», решение 03.07.2026:
 * секций «Мои»/«Все» нет). Все видят один плоский грид в порядке лайнапа; состояние
 * доступа живёт на самой карточке («Доступен до …»/«Доступ истёк», кнопка «Перейти»).
 * Коммерция берётся из course-сервиса, владение — из access-сервиса (useCourses).
 */
export default function CoursesPage() {
  const { courses, loading } = useCourses();

  // Закрытый по дате курс исчезает из каталога целиком. Разовый курс с истёкшим
  // доступом тоже пропадает (фактически закрылся) — виден только «под ключ» с «Продлить».
  const catalogue = courses.filter(
    (course) => !isClosed(course) && !isGoneForUser(course, accessState(course)),
  );

  const stateOf = (course: Course) => cardState(course, accessState(course));

  if (loading) {
    return (
      <section className={styles.allCourses}>
        <div className={styles.wide}>
          <div className={styles.grid} aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className={styles.cardSkeleton} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (catalogue.length === 0) {
    return (
      <section className={styles.allCourses}>
        <div className="container">
          <p className={styles.empty}>
            Каталог пока пуст. Загляни позже: здесь появятся новые курсы.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.allCourses}>
      <div className={styles.wide}>
        <div className={styles.grid}>
          {catalogue.map((course) => (
            <CourseCard key={course.id} course={course} state={stateOf(course)} />
          ))}
        </div>
      </div>
    </section>
  );
}
