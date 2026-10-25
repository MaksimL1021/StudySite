'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAuth } from '@/lib/auth';
import { courseProfile } from '@/lib/course-profile';
import { useEditMode } from '@/lib/edit-mode';
import { useAnnouncementsRead } from '@/lib/use-announcements';

import styles from './CourseHeader.module.css';

/**
 * Global course header (sticky, one row) — replaces the site header while inside
 * a course. Spec: Confluence «Навигация курса — шапки». «К курсам» pinned left,
 * «Профиль» pinned right; all six course sections sit together as one group
 * (Избранное/Объявления next to План/Python/…, not a separate right cluster).
 * Active section underlined. The local second row (внутри номера / в Избранном)
 * is a separate, later piece.
 */
export function CourseHeader({ courseId }: { courseId: string }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const base = `/learn/${courseId}`;
  const profileHref = `${base}/profile`;
  const onProfile = pathname === profileHref || pathname.startsWith(`${profileHref}/`);
  // Зелёный кружок непрочитанного у «Объявлений» — гаснет, когда прочитано всё.
  const { hasUnread } = useAnnouncementsRead();
  // Тумблер режима редактора: только у сотрудников (админ и помощник). Выключен —
  // курс выглядит как у ученика, включён — с редакторскими блоками (lib/edit-mode).
  const { staff, on: editOn, setOn: setEditOn } = useEditMode();

  const announcementsHref = `${base}/announcements`;
  const favoritesHref = `${base}/favorites`;
  // Состав разделов зависит от курса: «Python» есть только там, где курс «Python с
  // нуля» вплетён в программу (см. lib/course-profile).
  const { python } = courseProfile(courseId);
  const sections = [
    { href: base, label: 'План' },
    { href: `${base}/numbers`, label: 'Номера' },
    ...(python ? [{ href: `${base}/python`, label: 'Python' }] : []),
    { href: `${base}/variants`, label: 'Варианты' },
    { href: favoritesHref, label: 'Избранное' },
    { href: announcementsHref, label: 'Объявления' },
  ];

  // Инфо-блоки маршрута (/info/<slug>) открываются из «Плана», им он и подсвечен.
  const isActive = (href: string) =>
    href === base
      ? pathname === base || pathname.startsWith(`${base}/info/`)
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/courses" className={styles.back}>
          К курсам
        </Link>

        <nav className={styles.sections} aria-label="Разделы курса">
          {sections.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className={isActive(s.href) ? styles.active : undefined}
              aria-current={isActive(s.href) ? 'page' : undefined}
              {...(s.href === favoritesHref ? { 'data-nav-favorites': true } : {})}
            >
              {s.label}
              {s.href === announcementsHref && hasUnread && (
                <span className={styles.dot} aria-label="Есть непрочитанные" />
              )}
            </Link>
          ))}
        </nav>

        <div className={styles.account}>
          {staff && (
            <button
              type="button"
              role="switch"
              aria-checked={editOn}
              className={`${styles.editSwitch}${editOn ? ` ${styles.editSwitchOn}` : ''}`}
              aria-label="Режим редактора"
              title="Режим редактора"
              onClick={() => setEditOn(!editOn)}
            >
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchKnob} />
              </span>
            </button>
          )}
          {/* Пока сессия проверяется (/auth/me ещё в пути), раздел уже отрисован —
              см. LearnGate. Показывать в этот момент гостевой вариант нельзя: он бы
              сменился на имя с аватаркой, и шапка дёрнулась бы. Поэтому держим ту же
              разметку, просто имя появляется, когда придёт. */}
          {user || loading ? (
            <Link
              href={profileHref}
              className={`${styles.profile}${onProfile ? ` ${styles.profileActive}` : ''}`}
              aria-current={onProfile ? 'page' : undefined}
            >
              <span className={styles.profileName}>{user?.full_name ?? ''}</span>
              <span className={styles.avatar} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="3.4" />
                  <path d="M5.5 19.5c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6" />
                </svg>
              </span>
            </Link>
          ) : (
            <Link href={profileHref} className={styles.profileText}>
              Профиль
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
