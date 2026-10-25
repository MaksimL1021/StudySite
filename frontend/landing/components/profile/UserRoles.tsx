'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken, requireAccessToken } from '@/lib/auth-api';
import { isAdmin, useAuth } from '@/lib/auth';
import { listUsers, setUserRole } from '@/lib/user-api';
import type { User, UserRole } from '@/lib/types';

import styles from './profile.module.css';
import roles from './UserRoles.module.css';

/** Сколько строк тянем за раз: страница списка и шаг кнопки «Показать ещё». */
const PAGE = 20;

/** Роли в порядке возрастания прав — тем же порядком стоят кнопки в строке.
 *  «Снять роль» отдельной кнопкой не нужно: это возврат к «ученику». */
const ROLES: { value: UserRole; label: string; hint: string }[] = [
  { value: 'student', label: 'Ученик', hint: 'обычный доступ по покупкам' },
  { value: 'teacher', label: 'Помощник', hint: 'правит контент, но не удаляет' },
  { value: 'admin', label: 'Админ', hint: 'всё, включая удаление и роли' },
];

function roleLabel(role: UserRole): string {
  return ROLES.find((r) => r.value === role)?.label ?? role;
}

function joined(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * «Пользователи» — выдача ролей из админки. Раньше роль ставили руками в базе
 * (`psql` на сервере), то есть помощника нельзя было завести, не имея доступа к
 * машине.
 *
 * Экран живёт в профиле отдельным пунктом и виден только админу: заводить ради
 * него отдельный раздел не за что — это аккаунтная настройка, а не часть курса,
 * и оболочка профиля уже даёт и гейт на вход, и раскладку.
 *
 * Роль у пользователя одна (не набор), поэтому «снять роль» — это вернуть
 * «ученика», базовый уровень, с которым все и регистрируются. Свою роль здесь не
 * меняют: это и бэкенд запрещает (разжаловав себя, админ потеряет и сам экран).
 */
export function UserRoles() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const [query, setQuery] = useState('');
  // Запрос, по которому реально ходили: поле опережает его на время паузы набора.
  const [applied, setApplied] = useState('');
  const [items, setItems] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Пауза перед запросом: иначе на каждую букву уходил бы свой поиск.
  useEffect(() => {
    const timer = setTimeout(() => setApplied(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Ответ на устаревший поиск не должен затирать свежий: сверяемся не флагом из
  // замыкания, а самим запросом — он и есть ключ (см. «Грабли» в CLAUDE.md).
  const live = useRef('');
  useEffect(() => {
    // Не админ сюда и не ходит (эндпоинт ответил бы 403), и экран ниже скажет
    // об этом словами вместо ошибки запроса.
    const token = admin ? getAccessToken() : null;
    if (!token) {
      setLoading(false);
      return;
    }
    live.current = applied;
    setLoading(true);
    setError(null);
    listUsers(token, { query: applied, limit: PAGE })
      .then((page) => {
        if (live.current !== applied) return;
        setItems(page.items);
        setTotal(page.total);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (live.current !== applied) return;
        setError(err instanceof ApiError ? err.message : 'Не удалось загрузить список.');
        setLoading(false);
      });
  }, [applied, admin]);

  const loadMore = useCallback(() => {
    setError(null);
    listUsers(requireAccessToken(), { query: applied, limit: PAGE, offset: items.length })
      .then((page) => {
        if (live.current !== applied) return;
        setItems((prev) => [...prev, ...page.items]);
        setTotal(page.total);
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : 'Не удалось догрузить список.');
      });
  }, [applied, items.length]);

  async function assign(target: User, role: UserRole) {
    setBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await setUserRole(requireAccessToken(), target.id, role);
      setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setNotice(
        role === 'student'
          ? `${updated.email}: роль снята, теперь ученик`
          : `${updated.email}: теперь ${roleLabel(role).toLowerCase()}`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось изменить роль.');
    } finally {
      setBusyId(null);
    }
  }

  if (!user) return null;

  // Прямым адресом сюда может прийти кто угодно: пункт меню прячем, но маршрут
  // открыт. Говорим прямо, а не показываем 403 от первого же запроса.
  if (!admin) {
    return (
      <>
        <header>
          <h1 className={styles.pageTitle}>Пользователи</h1>
        </header>
        <div className={styles.panel}>
          <p className={styles.note}>Раздел доступен только админу.</p>
        </div>
      </>
    );
  }

  const rest = total - items.length;

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Пользователи</h1>
        <p className={styles.pageSub}>
          Кто правит контент и кто им пользуется. Роль выдаётся сразу, без письма.
        </p>
      </header>

      <div className={styles.panel}>
        <label className={roles.search}>
          <span className={styles.fieldHint}>Поиск по почте или имени</span>
          <input
            type="search"
            className={styles.textInput}
            value={query}
            maxLength={200}
            placeholder="ivanov@mail.ru"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        {loading ? (
          <p className={styles.note}>Загружаем…</p>
        ) : items.length === 0 ? (
          <p className={styles.note}>
            {applied ? 'Никого не нашли по этому запросу.' : 'Пользователей пока нет.'}
          </p>
        ) : (
          <ul className={roles.list}>
            {items.map((row) => {
              const self = row.id === user.id;
              return (
                <li key={row.id} className={roles.row}>
                  <div className={roles.who}>
                    <span className={roles.name}>
                      {row.full_name}
                      {self && <span className={roles.self}>это вы</span>}
                      {!row.is_verified && (
                        <span className={roles.unverified} title="Почта не подтверждена">
                          почта не подтверждена
                        </span>
                      )}
                    </span>
                    <span className={roles.email}>{row.email}</span>
                    <span className={roles.since}>с {joined(row.created_at)}</span>
                  </div>

                  {/* Своя строка показывает роль, но не даёт её менять: иначе админ
                      разжалует сам себя и потеряет этот же экран. */}
                  {self ? (
                    <span className={roles.ownRole}>{roleLabel(row.role)}</span>
                  ) : (
                    <span className={roles.actions}>
                      {ROLES.map(({ value, label, hint }) => {
                        const on = row.role === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            className={`${roles.role}${on ? ` ${roles.roleOn}` : ''}`}
                            aria-pressed={on}
                            title={hint}
                            disabled={on || busyId === row.id}
                            onClick={() => assign(row, value)}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {rest > 0 && !loading && (
          <button type="button" className={roles.more} onClick={loadMore}>
            Показать ещё {Math.min(rest, PAGE)} из {rest}
          </button>
        )}

        {error && <p className={`${styles.note} ${styles.noteError}`}>{error}</p>}
        {notice && !error && <p className={styles.note}>{notice}</p>}
      </div>
    </>
  );
}
