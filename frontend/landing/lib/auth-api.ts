/** Auth API calls. Хранение самих токенов — в `token-store.ts` (им пользуется и
 *  API-клиент, когда переподписывает протухший access); здесь оно реэкспортируется,
 *  потому что для остального кода точка входа в сессию одна.
 *
 *  Регистрации, подтверждения почты и восстановления пароля тут нет: аккаунты на
 *  площадке заводит преподаватель, он же меняет забытый пароль. */
import { ApiError, apiFetch } from './api';
import { getAccessToken } from './token-store';
import type { TokenPair, User } from './types';

export { clearTokens, getAccessToken, getRefreshToken, storeTokens } from './token-store';

/** Токен для запроса, который без сессии не имеет смысла (правка контента,
 *  загрузка разбора). Без токена бросаем тот же ApiError, что вернул бы сервер, —
 *  экранам остаётся один путь обработки ошибки вместо двух. */
export function requireAccessToken(): string {
  const token = getAccessToken();
  if (token === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
  return token;
}

export interface LoginInput {
  username: string;
  password: string;
}

export function loginRequest(input: LoginInput): Promise<TokenPair> {
  return apiFetch<TokenPair>('/auth/login', { method: 'POST', body: input });
}

export function fetchMe(token: string): Promise<User> {
  return apiFetch<User>('/auth/me', { token });
}

export function refreshRequest(refreshToken: string): Promise<TokenPair> {
  return apiFetch<TokenPair>('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  });
}
