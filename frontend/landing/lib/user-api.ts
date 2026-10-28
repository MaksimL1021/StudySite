/** Profile API calls (user service). All authed calls take the access token. */
import { apiFetch } from './api';
import type { User, UserPage, UserRole } from './types';

/** Update the display name. Returns the refreshed profile. */
export function updateName(token: string, fullName: string): Promise<User> {
  return apiFetch<User>('/users/me', {
    method: 'PATCH',
    token,
    body: { full_name: fullName },
  });
}

/**
 * Завести ученика от имени админа: аккаунт сразу подтверждён, письма нет.
 *
 * Маршрут живёт в auth (там пароли и таблица аккаунтов), поэтому путь без
 * префикса `/users`: шлюз отдаёт `/api/users/*` сервису user, а всё остальное
 * из `/api/` уходит в auth.
 */
export function createStudent(
  token: string,
  input: { username: string; password: string; full_name: string },
): Promise<User> {
  return apiFetch<User>('/auth/users', { method: 'POST', token, body: input });
}

// Админка «Пользователи»: список с поиском и выдача ролей. Открыто только админу,
// остальным эндпоинты отвечают 403, поэтому и пункт меню им не показываем.

/**
 * Страница списка пользователей: поиск по логину и имени, сотрудники сверху.
 *
 * Слэш в конце пути обязателен: шлюз отдаёт сервису user только то, что начинается
 * с `/api/users/`, а `/api/users` без слэша попадает в общий `/api/` и уходит в
 * auth, где такого маршрута нет.
 */
export function listUsers(
  token: string,
  params: { query?: string; limit?: number; offset?: number } = {},
): Promise<UserPage> {
  const search = new URLSearchParams({
    query: params.query ?? '',
    limit: String(params.limit ?? 20),
    offset: String(params.offset ?? 0),
  });
  return apiFetch<UserPage>(`/users/?${search}`, { token });
}

/** Выдать или снять роль. «Снять» — это вернуть `student`, базовый уровень. */
export function setUserRole(token: string, userId: string, role: UserRole): Promise<User> {
  return apiFetch<User>(`/users/${encodeURIComponent(userId)}/role`, {
    method: 'PATCH',
    token,
    body: { role },
  });
}

/** Удалить пользователя (только админ, себя нельзя). Ответ 204 без тела. */
export function deleteUser(token: string, userId: string): Promise<void> {
  return apiFetch<void>(`/users/${encodeURIComponent(userId)}`, { method: 'DELETE', token });
}
