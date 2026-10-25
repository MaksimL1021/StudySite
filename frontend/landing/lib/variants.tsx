'use client';

/**
 * Витрина «Варианты» из сервиса `content`: один источник правды и для списка, и
 * для страницы одного варианта.
 *
 * Провайдер стоит в `CourseShell`, как лента объявлений: список нужен сразу двум
 * экранам, а грузить его дважды незачем. Загрузка дедуплицируется ключом
 * `курс:токен` — тем же приёмом, что прогресс и объявления (см. «Грабли»).
 *
 * Правки редактора идут через этот же контекст, поэтому витрина обновляется на
 * месте, без перезагрузки страницы.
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

import { getAccessToken, requireAccessToken } from './auth-api';
import { useAuth } from './auth';
import {
  createVariant,
  deleteVariant,
  deleteVariantVideo,
  getVariants,
  saveVariantVideo,
  updateVariant,
  type Timecode,
  type VariantDraft,
  type VariantRow,
} from './variants-api';

export interface VariantSection {
  title: string;
  items: VariantRow[];
}
export interface VariantYear {
  year: string;
  sections: VariantSection[];
}

interface VariantsValue {
  /** Плоский список, как отдал бэкенд (нужен поиску варианта по id). */
  items: VariantRow[];
  /** Он же, разложенный по годам и разделам, — для витрины. */
  years: VariantYear[];
  ready: boolean;
  create: (draft: VariantDraft) => Promise<void>;
  update: (id: string, draft: Omit<VariantDraft, 'id'>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** Завести или переписать разбор варианта: файл и таймкоды. */
  saveVideo: (
    id: string,
    draft: { timecodes: Timecode[]; file?: File | null },
    onProgress?: (percent: number) => void,
  ) => Promise<void>;
  /** Убрать разбор; сам вариант остаётся в витрине. */
  removeVideo: (id: string) => Promise<void>;
  /** Перезапросить витрину: свежие подписанные ссылки на разборы, когда старая
   *  протухла у открытого плеера. */
  refresh: () => Promise<void>;
}

const VariantsContext = createContext<VariantsValue | null>(null);

/** Плоский список → год → раздел. Порядок внутри года задаёт бэкенд (position),
 *  поэтому здесь ничего не сортируем, только группируем. */
function toYears(items: VariantRow[]): VariantYear[] {
  const years: VariantYear[] = [];
  for (const item of items) {
    let year = years.find((y) => y.year === item.year);
    if (!year) {
      year = { year: item.year, sections: [] };
      years.push(year);
    }
    let section = year.sections.find((s) => s.title === item.section);
    if (!section) {
      section = { title: item.section, items: [] };
      year.sections.push(section);
    }
    section.items.push(item);
  }
  return years;
}

/** Надпись на плашке под видео: источник называем по имени, если он нам знаком. */
export function sourceLabel(url: string): string {
  if (url.includes('kompege.ru')) return 'Решать вариант на КЕГЭ';
  if (url.includes('yandex.')) return 'Решать вариант на Яндексе';
  return 'Решать вариант на источнике';
}

export function VariantsProvider({
  courseId,
  children,
}: {
  courseId: string;
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<VariantRow[]>([]);
  const [ready, setReady] = useState(false);
  const loadedKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    const token = getAccessToken();
    if (!token) return;
    setItems(await getVariants(courseId, token));
  }, [courseId]);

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
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    setReady(false);
    getVariants(courseId, token)
      .then((rows) => {
        if (loadedKey.current !== key) return;
        setItems(rows);
        setReady(true);
      })
      .catch(() => {
        if (loadedKey.current === key) loadedKey.current = null;
        setReady(true);
      });
  }, [courseId, user, loading]);

  const create = useCallback(
    async (draft: VariantDraft) => {
      await createVariant(draft, requireAccessToken());
      await refresh();
    },
    [refresh],
  );

  const update = useCallback(
    async (id: string, draft: Omit<VariantDraft, 'id'>) => {
      await updateVariant(id, draft, requireAccessToken());
      await refresh();
    },
    [refresh],
  );

  const remove = useCallback(async (id: string) => {
    await deleteVariant(id, requireAccessToken());
    setItems((prev) => prev.filter((v) => v.id !== id));
  }, []);

  // Разбор отдаёт в ответе сам вариант, уже со свежей подписанной ссылкой на
  // файл, — поэтому витрину не перезапрашиваем, а подменяем одну строку.
  const replace = useCallback((row: VariantRow) => {
    setItems((prev) => prev.map((v) => (v.id === row.id ? row : v)));
  }, []);

  const saveVideo = useCallback(
    async (
      id: string,
      draft: { timecodes: Timecode[]; file?: File | null },
      onProgress?: (percent: number) => void,
    ) => {
      replace(await saveVariantVideo(id, draft, requireAccessToken(), onProgress));
    },
    [replace],
  );

  const removeVideo = useCallback(
    async (id: string) => {
      replace(await deleteVariantVideo(id, requireAccessToken()));
    },
    [replace],
  );

  const value = useMemo<VariantsValue>(
    () => ({
      items,
      years: toYears(items),
      ready,
      create,
      update,
      remove,
      saveVideo,
      removeVideo,
      refresh,
    }),
    [items, ready, create, update, remove, saveVideo, removeVideo, refresh],
  );

  return <VariantsContext.Provider value={value}>{children}</VariantsContext.Provider>;
}

export function useVariants(): VariantsValue {
  const ctx = useContext(VariantsContext);
  if (ctx === null) {
    throw new Error('useVariants must be used within a VariantsProvider');
  }
  return ctx;
}
