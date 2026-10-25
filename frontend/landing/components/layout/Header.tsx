'use client';

// import Image from 'next/image'; // вернуть вместе с логотипом в шапке (см. ниже)
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAuth } from '@/lib/auth';

import styles from './Header.module.css';

const NAV = [
  { href: '/', label: 'Главная' },
  { href: '/courses', label: 'Курсы' },
  { href: '/about', label: 'О себе' },
  { href: '/reviews', label: 'Отзывы' },
];

export function Header() {
  const pathname = usePathname();
  const { user } = useAuth();

  // Внутри курса действует своя шапка (CourseHeader), сайтовая скрывается.
  if (pathname.startsWith('/learn/')) return null;

  const onProfile = pathname === '/profile' || pathname.startsWith('/profile/');

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.left}>
          {/* Логотип временно скрыт (отложен, не удалён) — вернуть можно, раскомментировав блок ниже.
              .brand абсолютно спозиционирован, поэтому на раскладку nav это не влияет. */}
          {/* <Link href="/" className={styles.brand} aria-label="На главную">
            <Image src="/logo.svg" alt="" width={38} height={38} priority />
          </Link> */}

          <nav className={styles.nav}>
            {NAV.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={isActive ? styles.active : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={styles.account}>
          {user ? (
            <Link
              href="/profile"
              className={`${styles.profile}${onProfile ? ` ${styles.profileActive}` : ''}`}
              aria-current={onProfile ? 'page' : undefined}
            >
              <span className={styles.profileName}>{user.full_name}</span>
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
            <>
              <Link href="/login" className={styles.login}>
                Войти
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
