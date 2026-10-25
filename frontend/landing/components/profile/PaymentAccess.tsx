'use client';

import Link from 'next/link';

import { useAuth } from '@/lib/auth';
import { accessState, canRenew, isClosed, isGoneForUser } from '@/lib/courses';
import { usePurchase } from '@/lib/use-purchase';
import { useCourses } from '@/lib/use-courses';

import styles from './profile.module.css';

/**
 * «Оплата и доступ» — курсы, которые пользователь купил, оформление как в профиле
 * (заголовок + строка доступа + максимум одна кнопка). Кнопка только у помесячного
 * курса «под ключ», оплаченного НЕ до последнего дня → «Продлить» (и при активном,
 * и при истёкшем доступе). Всё остальное висит со статусом без кнопки. Владение и
 * срок — из реального доступа (access-сервис через useCourses).
 */
export function PaymentAccess() {
  const { user } = useAuth();
  const { courses, loading } = useCourses();
  const { buy, busy, error } = usePurchase();
  if (!user) return null;

  // Купленные курсы с каким-либо доступом. Не показываем: не купленные и разовые с
  // истёкшим доступом (они фактически исчезли с платформы), а также закрытые по дате.
  const owned = courses.filter((course) => {
    if (isClosed(course)) return false;
    const access = accessState(course);
    return access !== 'none' && !isGoneForUser(course, access);
  });

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Оплата и доступ</h1>
        <p className={styles.pageSub}>Твои курсы, доступ и продление.</p>
      </header>

      {loading ? (
        <div className={styles.panel}>
          <p className={styles.note}>Загружаем твои курсы…</p>
        </div>
      ) : owned.length > 0 ? (
        <div className={styles.panel}>
          <div className={styles.access}>
            {owned.map((course) => {
              const access = accessState(course);
              const renewable = canRenew(course);
              const busyThis = busy === `${course.id}:installment`;

              return (
                <div key={course.id} className={styles.accessCard}>
                  <div className={styles.accessInfo}>
                    <p className={styles.accessTitle}>{course.title}</p>
                    {access === 'active' && (
                      <span className={`${styles.accessStatus} ${styles.statusActive}`}>
                        <span className={`${styles.dot} ${styles.dotActive}`} aria-hidden="true" />
                        {course.accessUntil
                          ? `Доступ активен до ${course.accessUntil}`
                          : 'Доступ активен'}
                      </span>
                    )}
                    {access === 'expired' && (
                      <span className={`${styles.accessStatus} ${styles.statusExpired}`}>
                        <span className={`${styles.dot} ${styles.dotExpired}`} aria-hidden="true" />
                        Доступ истёк
                      </span>
                    )}
                  </div>

                  {/* Продлить — помесячный флагман, пока есть куда продлевать (canRenew).
                      Иначе неактивная кнопка-статус, чтобы карточка не выглядела пустой. */}
                  {renewable ? (
                    <button
                      type="button"
                      className={`btn btn-outline btn-sm ${styles.accessAction}`}
                      onClick={() => buy(course.id, 'installment')}
                      disabled={busyThis}
                    >
                      {busyThis ? 'Продлеваем…' : 'Продлить'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-outline btn-sm ${styles.accessAction}`}
                      disabled
                    >
                      {access === 'active' ? 'Активен' : 'Истёк'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {error !== null ? (
            <p className={`${styles.note} ${styles.noteError}`}>{error}</p>
          ) : (
            <p className={styles.note}>Оплата вручную, без автосписаний.</p>
          )}
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Нет активных курсов</p>
          <p className={styles.emptyText}>Выбери курс в каталоге, доступ появится здесь.</p>
          <Link href="/courses" className="btn btn-primary btn-sm">
            К курсам
          </Link>
        </div>
      )}
    </>
  );
}
