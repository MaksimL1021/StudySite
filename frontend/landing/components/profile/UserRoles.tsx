'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken, requireAccessToken } from '@/lib/auth-api';
import { isAdmin, useAuth } from '@/lib/auth';
import { createStudent, deleteUser, listUsers, setUserRole } from '@/lib/user-api';
import type { User, UserRole } from '@/lib/types';

import styles from './profile.module.css';
import roles from './UserRoles.module.css';

/** Сколько строк тянем за раз: страница списка и шаг кнопки «Показать ещё». */
const PAGE = 20;

/** Пароль ученику называет преподаватель, поэтому он должен быть читаемым
 *  вслух: без похожих друг на друга символов (0 и O, 1 и l) и без регистра,
 *  который придётся переспрашивать. */
const PASSWORD_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
const PASSWORD_LENGTH = 10;

function suggestPassword(): string {
  const bytes = new Uint32Array(PASSWORD_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join('');
}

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
 *
 * Удаление в два нажатия прямо в строке: «Удалить» превращает её в «Удалить
 * навсегда?» с отменой. Браузерный confirm не берём: он блокирует страницу и
 * выглядит чужим. Себя удалить нельзя по той же причине, что и роль поменять.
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
  // Строка, у которой нажали «Удалить» и ждут подтверждения.
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Форма «завести ученика»: саморегистрации на площадке нет, аккаунты раздаёт
  // преподаватель, поэтому пароль задаётся здесь и остаётся на экране, пока
  // админ его не передал.
  const [form, setForm] = useState({ full_name: '', username: '', password: '' });
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);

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

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const student = await createStudent(requireAccessToken(), {
        full_name: form.full_name.trim(),
        username: form.username,
        password: form.password,
      });
      // Новый ученик встаёт первым, чтобы его было видно без поиска.
      setItems((prev) => [student, ...prev]);
      setTotal((prev) => prev + 1);
      setCreated({ username: student.username, password: form.password });
      setForm({ full_name: '', username: '', password: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось завести ученика.');
    } finally {
      setCreating(false);
    }
  }

  async function assign(target: User, role: UserRole) {
    setBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await setUserRole(requireAccessToken(), target.id, role);
      setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setNotice(
        role === 'student'
          ? `${updated.username}: роль снята, теперь ученик`
          : `${updated.username}: теперь ${roleLabel(role).toLowerCase()}`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось изменить роль.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(target: User) {
    setBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      await deleteUser(requireAccessToken(), target.id);
      setItems((prev) => prev.filter((u) => u.id !== target.id));
      setTotal((prev) => prev - 1);
      setNotice(`${target.username}: аккаунт удалён`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось удалить пользователя.');
    } finally {
      setBusyId(null);
      setConfirmId(null);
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
          Кто правит контент и кто им пользуется. Роль выдаётся сразу.
        </p>
      </header>

      <div className={styles.panel}>
        <h2 className={roles.formTitle}>Завести ученика</h2>
        <p className={styles.note}>
          Логин и пароль задаёте вы и передаёте их ученику сами: почты у аккаунта нет.
        </p>
        <form className={roles.form} onSubmit={create}>
          <label className={roles.field}>
            <span className={styles.fieldHint}>Имя</span>
            <input
              type="text"
              className={styles.textInput}
              value={form.full_name}
              maxLength={200}
              required
              placeholder="Иван Иванов"
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
            />
          </label>
          <label className={roles.field}>
            <span className={styles.fieldHint}>Логин: латиница, цифры, точка, дефис</span>
            <input
              type="text"
              className={styles.textInput}
              value={form.username}
              required
              minLength={3}
              maxLength={32}
              pattern="[a-z0-9][a-z0-9._-]{2,31}"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="ivanov"
              onChange={(e) =>
                setForm((f) => ({ ...f, username: e.target.value.trim().toLowerCase() }))
              }
            />
          </label>
          <label className={roles.field}>
            <span className={styles.fieldHint}>Пароль, не короче 8 символов</span>
            <span className={roles.passRow}>
              <input
                type="text"
                className={styles.textInput}
                value={form.password}
                minLength={8}
                maxLength={128}
                required
                placeholder="придумайте или сгенерируйте"
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
              <button
                type="button"
                className={roles.suggest}
                onClick={() => setForm((f) => ({ ...f, password: suggestPassword() }))}
              >
                Придумать
              </button>
            </span>
          </label>
          <button type="submit" className={roles.submit} disabled={creating}>
            {creating ? 'Заводим…' : 'Завести'}
          </button>
        </form>

        {created && (
          <p className={roles.created}>
            Готово. Передайте ученику: логин {created.username} и пароль {created.password}
          </p>
        )}
      </div>

      <div className={styles.panel}>
        <label className={roles.search}>
          <span className={styles.fieldHint}>Поиск по логину или имени</span>
          <input
            type="search"
            className={styles.textInput}
            value={query}
            maxLength={200}
            placeholder="ivanov"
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
                    </span>
                    <span className={roles.email}>{row.username}</span>
                    <span className={roles.since}>с {joined(row.created_at)}</span>
                  </div>

                  {/* Своя строка показывает роль, но не даёт её менять: иначе админ
                      разжалует сам себя и потеряет этот же экран. */}
                  {self ? (
                    <span className={roles.ownRole}>{roleLabel(row.role)}</span>
                  ) : confirmId === row.id ? (
                    <span className={roles.actions}>
                      <span className={roles.confirmText}>Удалить {row.username} навсегда?</span>
                      <button
                        type="button"
                        className={`${roles.role} ${roles.danger}`}
                        disabled={busyId === row.id}
                        onClick={() => remove(row)}
                      >
                        {busyId === row.id ? 'Удаляем…' : 'Удалить'}
                      </button>
                      <button
                        type="button"
                        className={roles.role}
                        disabled={busyId === row.id}
                        onClick={() => setConfirmId(null)}
                      >
                        Отмена
                      </button>
                    </span>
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
                      <button
                        type="button"
                        className={`${roles.role} ${roles.remove}`}
                        disabled={busyId === row.id}
                        aria-label={`Удалить ${row.username}`}
                        onClick={() => setConfirmId(row.id)}
                      >
                        Удалить
                      </button>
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
