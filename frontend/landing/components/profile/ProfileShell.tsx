'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { isAdmin, useAuth } from '@/lib/auth';

import styles from './profile.module.css';

/* Минимальные геом-иконки в идиоме accents.tsx: тонкая линия, currentColor,
   декоративные (aria-hidden). Никаких иконочных библиотек — держим стек лёгким. */
function IconPerson() {
  return (
    <svg
      className={styles.navIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 19.5c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6" />
    </svg>
  );
}
function IconCard() {
  return (
    <svg
      className={styles.navIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <line x1="3" y1="10.2" x2="21" y2="10.2" />
      <line x1="6.5" y1="14.5" x2="11" y2="14.5" />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg
      className={styles.navIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9.5" cy="8.5" r="3" />
      <path d="M3.5 19c0-3 2.7-5 6-5s6 2 6 5" />
      <path d="M16 6.2a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.6c1.9.6 3 2.2 3 4.4" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg
      className={styles.navIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.6V12l3 2" />
    </svg>
  );
}

export function ProfileShell({
  children,
  basePath = '/profile',
}: {
  children: ReactNode;
  /** База путей профиля: `/profile` снаружи курса, `/learn/[id]/profile` внутри курса. */
  basePath?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const nav = [
    { href: basePath, label: 'Личные данные', hint: 'Имя, почта и аккаунт', Icon: IconPerson },
    {
      href: `${basePath}/payment`,
      label: 'Оплата и доступ',
      hint: 'Курсы и сроки доступа',
      Icon: IconCard,
    },
    {
      href: `${basePath}/history`,
      label: 'История покупок',
      hint: 'Платежи и чеки',
      Icon: IconClock,
    },
    // Админский пункт: у остальных его нет, а эндпоинты за ним отвечают 403.
    // Отдельного раздела под админку не заводим — это аккаунтная настройка, и
    // оболочка профиля уже даёт и гейт на вход, и раскладку.
    ...(isAdmin(user)
      ? [
          {
            href: `${basePath}/users`,
            label: 'Пользователи',
            hint: 'Роли и права',
            Icon: IconUsers,
          },
        ]
      : []),
  ];

  // Только для авторизованных: как только сессия подтянулась и юзера нет — на вход.
  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <section className={styles.section}>
        <div className="container">
          <div className={styles.shell}>
            <div className={`${styles.skel} ${styles.skelSidebar}`} aria-hidden="true" />
            <div className={`${styles.skel} ${styles.skelPanel}`} aria-hidden="true" />
          </div>
        </div>
      </section>
    );
  }

  const initial = (user.full_name.trim().charAt(0) || user.email.charAt(0) || '?').toUpperCase();

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.shell}>
          <aside className={styles.sidebar} aria-label="Разделы профиля">
            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">
                {initial}
              </span>
              <span className={styles.identityText}>
                <span className={styles.name}>{user.full_name}</span>
                <span className={styles.email}>{user.email}</span>
              </span>
            </div>

            <nav className={styles.nav}>
              {nav.map(({ href, label, hint, Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`${styles.navItem}${active ? ` ${styles.navActive}` : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon />
                    <span className={styles.navText}>
                      <span className={styles.navLabel}>{label}</span>
                      <span className={styles.navHint}>{hint}</span>
                    </span>
                  </Link>
                );
              })}
            </nav>

            <button type="button" className={styles.logout} onClick={logout}>
              <svg
                className={styles.navIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h9" />
                <path d="M11 12h9m0 0-3-3m3 3-3 3" />
              </svg>
              Выйти
            </button>
          </aside>

          <div className={styles.content}>{children}</div>
        </div>
      </div>
    </section>
  );
}
