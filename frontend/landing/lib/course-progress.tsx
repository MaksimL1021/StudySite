'use client';

/**
 * Single source of truth for a user's progress inside one course. Loads the whole
 * course progress once (one GET) when mounted under /learn, holds it as per-namespace
 * Sets, and pushes every toggle to the progress service optimistically (revert on
 * failure). All the per-feature hooks (favorites, plan, variants, python, works,
 * announcements) are thin adapters over this context — the backend stores opaque
 * ids per namespace, so they share one store instead of six localStorage buckets.
 *
 * Requires an authenticated user; the /learn area is gated by {@link LearnGate}.
 */

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { getAccessToken } from './auth-api';
import { useAuth } from './auth';
import {
  PROGRESS_NAMESPACES,
  getProgress,
  setProgressFlag,
  type ProgressNamespace,
} from './progress-api';

type Flags = Record<ProgressNamespace, Set<string>>;

function emptyFlags(): Flags {
  return PROGRESS_NAMESPACES.reduce((acc, ns) => {
    acc[ns] = new Set<string>();
    return acc;
  }, {} as Flags);
}

interface CourseProgressValue {
  /** Marked item ids per namespace. Every namespace is always present. */
  flags: Flags;
  /** False until the initial load finishes (SSR-safe: starts false). */
  ready: boolean;
  /** Set or clear one marker (optimistic; reverts if the request fails). */
  setFlag: (namespace: ProgressNamespace, itemId: string, done: boolean) => void;
}

const CourseProgressContext = createContext<CourseProgressValue | null>(null);

export function CourseProgressProvider({
  courseId,
  children,
}: {
  courseId: string;
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const [flags, setFlags] = useState<Flags>(emptyFlags);
  const [ready, setReady] = useState(false);
  // Курс + токен, которым прогресс уже загружен. Эффект перезапускается на каждое
  // изменение сессии (user появился, loading снялся), а запрос нужен один: без этой
  // отметки на каждое открытие раздела уходило по три одинаковых GET.
  const loadedKey = useRef<string | null>(null);

  // Грузим прогресс сразу, как только в браузере есть токен, НЕ дожидаясь ответа
  // /auth/me: токен всё равно проверяет сам сервис прогресса, а ожидание валидации
  // раньше выстраивало запросы в цепочку (сначала /auth/me, и только потом всё
  // остальное) и добавляло целый круг ожидания к открытию страницы. Если токен
  // окажется негодным, запрос просто не удастся, а LearnGate уведёт на /login.
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      // Токена нет вовсе — ждать нечего. Пока сессия ещё проверяется, не
      // объявляем готовность: иначе экраны решат, что данных просто нет.
      loadedKey.current = null;
      if (!loading) {
        setFlags(emptyFlags());
        setReady(true);
      }
      return;
    }
    const key = `${courseId}:${token}`;
    if (loadedKey.current === key) return; // этим токеном прогресс уже грузили
    loadedKey.current = key;
    setReady(false);
    getProgress(courseId, token)
      .then((state) => {
        // Ответ нужен, только если с тех пор не сменились курс или сессия. Проверяем
        // это ключом, а НЕ флагом из замыкания эффекта: эффект перезапускается на
        // каждое изменение сессии, и флаг снимался бы у запроса, который как раз и
        // держит эту загрузку, — экран оставался бы «загружающимся» навсегда.
        if (loadedKey.current !== key) return;
        const next = emptyFlags();
        for (const ns of PROGRESS_NAMESPACES) next[ns] = new Set(state.flags[ns] ?? []);
        setFlags(next);
        setReady(true);
      })
      .catch(() => {
        // Не получилось — снимаем отметку, чтобы следующая попытка (смена сессии,
        // переход в другой курс) сходила в сеть заново.
        if (loadedKey.current === key) loadedKey.current = null;
        setReady(true);
      });
  }, [courseId, user, loading]);

  const setFlag = useCallback(
    (namespace: ProgressNamespace, itemId: string, done: boolean) => {
      setFlags((prev) => {
        const next = new Set(prev[namespace]);
        if (done) next.add(itemId);
        else next.delete(itemId);
        return { ...prev, [namespace]: next };
      });
      const token = getAccessToken();
      if (!token) return;
      setProgressFlag(courseId, namespace, itemId, done, token).catch(() => {
        // Revert the optimistic change so the UI matches the server again.
        setFlags((prev) => {
          const revert = new Set(prev[namespace]);
          if (done) revert.delete(itemId);
          else revert.add(itemId);
          return { ...prev, [namespace]: revert };
        });
      });
    },
    [courseId],
  );

  const value = useMemo<CourseProgressValue>(
    () => ({ flags, ready, setFlag }),
    [flags, ready, setFlag],
  );

  return <CourseProgressContext.Provider value={value}>{children}</CourseProgressContext.Provider>;
}

export function useCourseProgress(): CourseProgressValue {
  const ctx = useContext(CourseProgressContext);
  if (ctx === null) {
    throw new Error('useCourseProgress must be used within a CourseProgressProvider');
  }
  return ctx;
}

/**
 * Auth gate for the whole /learn area: анонимного посетителя уводим на /login.
 *
 * Гейт НЕ ждёт ответа /auth/me: пока сессия проверяется, но токен в браузере есть,
 * раздел уже рендерится — иначе экран не монтировался до конца проверки, а значит и
 * загрузка контента номера не начиналась, и запросы выстраивались в цепочку
 * (/auth/me → /progress и /content). Токен в любом случае проверяют сами сервисы,
 * так что «оптимистичный» рендер ничего не открывает: если сессия окажется негодной,
 * запросы не удадутся, а этот же эффект уведёт на /login.
 *
 * Первый кадр всё равно пустой: localStorage доступен только на клиенте, и рендерить
 * на сервере одно, а при гидрации другое — нельзя.
 */
export function LearnGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    setHasToken(getAccessToken() !== null);
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (user) return <>{children}</>;
  // Сессия ещё проверяется, но токен есть — показываем раздел, не дожидаясь ответа.
  if (loading && hasToken) return <>{children}</>;
  return null;
}
