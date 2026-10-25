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

/** Request an email change: a six-digit confirmation code is sent to the new address. */
export function requestEmailChange(token: string, newEmail: string): Promise<{ detail: string }> {
  return apiFetch<{ detail: string }>('/users/me/email', {
    method: 'POST',
    token,
    body: { new_email: newEmail },
  });
}

/** Confirm the pending email change with the six-digit code. Returns the updated profile. */
export function confirmEmailChange(token: string, code: string): Promise<User> {
  return apiFetch<User>('/users/me/email/confirm', {
    method: 'POST',
    token,
    body: { code },
  });
}

// Админка «Пользователи»: список с поиском и выдача ролей. Открыто только админу,
// остальным эндпоинты отвечают 403, поэтому и пункт меню им не показываем.

/**
 * Страница списка пользователей: поиск по почте и имени, сотрудники сверху.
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
