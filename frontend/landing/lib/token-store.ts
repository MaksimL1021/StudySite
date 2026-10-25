/**
 * Хранение пары токенов в localStorage. Вынесено из `auth-api.ts` отдельным
 * модулем, потому что читать и обновлять токены нужно и самому API-клиенту
 * (`api.ts` переподписывает протухший access по refresh и повторяет запрос), а
 * `auth-api.ts` сам построен поверх `api.ts` — общий низкоуровневый модуль
 * разрывает этот круг.
 */

import type { TokenPair } from './types';

const ACCESS_KEY = 'sfc_access_token';
const REFRESH_KEY = 'sfc_refresh_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function storeTokens(tokens: TokenPair): void {
  window.localStorage.setItem(ACCESS_KEY, tokens.access_token);
  window.localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
}

export function clearTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}
