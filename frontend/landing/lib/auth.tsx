'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ApiError } from './api';
import {
  clearTokens,
  fetchMe,
  getAccessToken,
  loginRequest,
  storeTokens,
  type LoginInput,
} from './auth-api';
import type { User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthed: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
  /** Replace the cached user after a profile edit returned a fresh representation. */
  applyUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadCurrentUser(): Promise<User | null> {
  const access = getAccessToken();
  if (access === null) return null;
  try {
    // Протухший access чинит сам API-клиент: он переподписывается по refresh и
    // повторяет запрос (см. lib/api.ts). Раньше эта же логика дублировалась здесь,
    // и на старте страницы уходило два параллельных обмена refresh.
    return await fetchMe(access);
  } catch (err) {
    // Токены стираем, ТОЛЬКО если сервер сказал «сессии нет» (и переподписаться по
    // refresh не вышло). Раньше чистка стояла на любой сбой, и оборванный запрос —
    // например, когда посетитель ушёл со страницы, пока /auth/me был в полёте, —
    // разлогинивал по-настоящему: на следующей странице токенов уже не было.
    if (err instanceof ApiError && err.status === 401) clearTokens();
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadCurrentUser()
      .then((loaded) => {
        if (!active) return;
        setUser(loaded);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const tokens = await loginRequest(input);
    storeTokens(tokens);
    setUser(await fetchMe(tokens.access_token));
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const applyUser = useCallback((next: User) => {
    setUser(next);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthed: user !== null,
      login,
      logout,
      applyUser,
    }),
    [user, loading, login, logout, applyUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === null) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

/**
 * Может ли пользователь править контент курса: админ и его помощники (помощник =
 * роль `teacher`). Тот же набор ролей, что гейтит запись на бэкенде
 * (`EDITOR_ROLES` в сервисе content), — здесь он решает только, показывать ли
 * редакторские кнопки.
 */
export function isEditor(user: User | null): boolean {
  return user?.role === 'admin' || user?.role === 'teacher';
}

/**
 * Может ли пользователь удалять контент. Помощник пишет и правит, но убрать из
 * ленты то, что ученики уже прочитали, может только админ — тот же расклад, что
 * и в гарде сервиса content (`require_admin`).
 */
export function isAdmin(user: User | null): boolean {
  return user?.role === 'admin';
}
