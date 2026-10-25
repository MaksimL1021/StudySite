'use client';

/**
 * Лента объявлений курса: один источник правды на весь раздел `/learn/<курс>`.
 *
 * Читателей двое и они на разных уровнях дерева: сама лента и шапка курса
 * (зелёный кружок «есть непрочитанные»), поэтому список грузится один раз здесь,
 * а не в каждом из них. Устроено так же, как `CourseProgressProvider`: провайдер
 * стоит в `CourseShell`, хуки над ним тонкие.
 *
 * Правки редактора (публикация, правка, удаление) идут через тот же контекст:
 * список после них обновляется на месте, без перезагрузки страницы.
 */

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

import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  type Announcement,
  type AnnouncementDraft,
} from './announcements-api';
import { ApiError } from './api';
import { getAccessToken } from './auth-api';
import { useAuth } from './auth';

interface AnnouncementsValue {
  items: Announcement[];
  /** False, пока не закончилась первая загрузка (SSR-safe: стартует false). */
  ready: boolean;
  /** Опубликовать объявление (редактор). */
  create: (draft: AnnouncementDraft) => Promise<void>;
  /** Переписать объявление (редактор). */
  update: (id: string, draft: AnnouncementDraft) => Promise<void>;
  /** Удалить объявление (редактор). */
  remove: (id: string) => Promise<void>;
}

const AnnouncementsContext = createContext<AnnouncementsValue | null>(null);

/** Новое сверху: тот же порядок, что отдаёт бэкенд, держим и после правок. */
function sortFeed(items: Announcement[]): Announcement[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

function requireToken(): string {
  const token = getAccessToken();
  if (token === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
  return token;
}

export function AnnouncementsProvider({
  courseId,
  children,
}: {
  courseId: string;
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [ready, setReady] = useState(false);
  // Курс + токен, которым лента уже загружена: эффект перезапускается на каждое
  // изменение сессии, а запрос нужен один (см. course-progress.tsx).
  const loadedKey = useRef<string | null>(null);

  // Грузим, как только в браузере есть токен, не дожидаясь ответа /auth/me — той
  // же логикой, что и прогресс курса (см. course-progress.tsx).
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      loadedKey.current = null;
      if (!loading) {
        setItems([]);
        setReady(true);
      }
      return;
    }
    const key = `${courseId}:${token}`;
    if (loadedKey.current === key) return; // этим токеном ленту уже грузили
    loadedKey.current = key;
    setReady(false);
    getAnnouncements(courseId, token)
      .then((feed) => {
        // Сверяемся по ключу, а не по флагу эффекта (см. course-progress.tsx).
        if (loadedKey.current !== key) return;
        setItems(sortFeed(feed));
        setReady(true);
      })
      .catch(() => {
        // Лента останется пустой, но следующая попытка сходит в сеть заново.
        if (loadedKey.current === key) loadedKey.current = null;
        setReady(true);
      });
  }, [courseId, user, loading]);

  const create = useCallback(
    async (draft: AnnouncementDraft) => {
      const created = await createAnnouncement(courseId, draft, requireToken());
      setItems((prev) => sortFeed([...prev, created]));
    },
    [courseId],
  );

  const update = useCallback(async (id: string, draft: AnnouncementDraft) => {
    const updated = await updateAnnouncement(id, draft, requireToken());
    setItems((prev) => sortFeed(prev.map((item) => (item.id === id ? updated : item))));
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteAnnouncement(id, requireToken());
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const value = useMemo<AnnouncementsValue>(
    () => ({ items, ready, create, update, remove }),
    [items, ready, create, update, remove],
  );

  return <AnnouncementsContext.Provider value={value}>{children}</AnnouncementsContext.Provider>;
}

export function useAnnouncements(): AnnouncementsValue {
  const ctx = useContext(AnnouncementsContext);
  if (ctx === null) {
    throw new Error('useAnnouncements must be used within an AnnouncementsProvider');
  }
  return ctx;
}
