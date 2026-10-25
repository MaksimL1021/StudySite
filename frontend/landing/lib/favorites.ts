'use client';

/**
 * Сквозное «Избранное» курса (Confluence «Под ключ · Раздел „Избранное"»). Звезда
 * на карточке задачи (во всех гранях всех номеров) кладёт задачу сюда; раздел
 * «Избранное» показывает те же карточки с полным путём в шапке.
 *
 * Хранилище — общий прогресс курса (namespace `favorites`), где лежат только id
 * задач. id задачи — это `ContentTask.id` сервиса content, вида
 * `numbers/<номер>/<слаг-грани>/<подномер>.png`: он уже несёт номер и грань, поэтому
 * карточку для «Избранного» просто перезапрашиваем у content по этим id, ничего
 * своего не денормализуем.
 */

import { useEffect, useMemo, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getNumberContent, type ContentTask, type Face } from './content-api';
import { toFaces, type NumberBlock, type NumberFace } from './number-content';
import { useCourseProgress } from './course-progress';

/** Разобранные части id задачи: номер и слаг-грани нужны, чтобы перезапросить
 *  содержимое номера и найти задачу в нём. */
export interface FavoriteRef {
  id: string;
  number: string;
  granSlug: string;
}

const ID_RE = /^numbers\/([^/]+)\/([^/]+)\/\d+\.[a-z0-9]+$/i;

export function parseFavoriteId(id: string): FavoriteRef | null {
  const m = ID_RE.exec(id);
  if (!m) return null;
  const [, number, granSlug] = m;
  return { id, number, granSlug };
}

/** Отметки текущего пользователя: только id + toggle/remove, без содержимого задач
 *  (за ним — {@link useFavoriteTasks}). Годится и для одной звезды на карточке
 *  (нужен только `has`/`toggle`), не тянет лишний фетч контента. */
export function useFavorites(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const ids = flags.favorites;

  const has = (id: string) => ids.has(id);
  const toggle = (id: string) => setFlag('favorites', id, !ids.has(id));
  const remove = (id: string) => setFlag('favorites', id, false);

  return { ids, ready, has, toggle, remove };
}

/** Одна отмеченная задача с реальным содержимым — то, что «Избранное» рисует
 *  карточкой (условие/ответ/скачивание, как в разборе номера). */
export interface FavoriteTaskInfo {
  id: string;
  number: string;
  face: Face;
  block: NumberBlock;
  /** 0-based позиция задачи в блоке — совпадает с степпером разбора (index+1). */
  index: number;
  task: ContentTask;
}

/** Отметки + их реальное содержимое, для экрана «Избранное». Запрашивает content
 *  по номерам с отметками (тот же запрос, что и страница номера) и держит уже
 *  полученное: догружается только номер, которого ещё нет, а снятие звезды сети
 *  не касается вовсе. Отметка на задачу, которой больше нет в номере, молча
 *  пропускается — так безопаснее, чем падать на рассинхроне. */
export function useFavoriteTasks(courseId: string) {
  const { ids, ready: favReady, remove } = useFavorites(courseId);

  const refs = useMemo(
    () => [...ids].map(parseFavoriteId).filter((r): r is FavoriteRef => r !== null),
    [ids],
  );
  const numbers = useMemo(
    () =>
      [...new Set(refs.map((r) => r.number))].sort((a, b) =>
        a.localeCompare(b, 'ru', { numeric: true }),
      ),
    [refs],
  );
  const [byNumber, setByNumber] = useState<Map<string, NumberFace[]>>(new Map());
  // Номера, по которым запрос уже завершился — успешно или нет. Экран готов, когда
  // разобраны все нужные: неудачный номер просто не даст карточек, но не оставит
  // «Избранное» в вечной загрузке.
  const [resolved, setResolved] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Догружаем ТОЛЬКО новые номера. Раньше любая правка отметок перезапрашивала
    // содержимое всех номеров разом, и список моргал «Загрузка…» даже когда звезду
    // просто сняли и грузить было нечего.
    const missing = numbers.filter((n) => !resolved.has(n));
    if (missing.length === 0) return;
    const token = getAccessToken();
    if (!token) return;
    let active = true;
    Promise.all(
      missing.map((n) =>
        getNumberContent(courseId, n, token)
          .then((detail) => [n, toFaces(detail)] as const)
          .catch(() => [n, null] as const),
      ),
    ).then((pairs) => {
      if (!active) return;
      setByNumber((prev) => {
        const next = new Map(prev);
        for (const [n, faces] of pairs) if (faces) next.set(n, faces);
        return next;
      });
      setResolved((prev) => {
        const next = new Set(prev);
        for (const [n] of pairs) next.add(n);
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [numbers, resolved, courseId]);

  const items = useMemo(() => {
    const out: FavoriteTaskInfo[] = [];
    for (const ref of refs) {
      const faces = byNumber.get(ref.number);
      if (!faces) continue;
      for (const fg of faces) {
        const block = fg.blocks.find((b) => b.id === ref.granSlug);
        if (!block) continue;
        const index = block.tasks.findIndex((t) => t.id === ref.id);
        if (index === -1) continue;
        out.push({
          id: ref.id,
          number: ref.number,
          face: fg.face,
          block,
          index,
          task: block.tasks[index],
        });
        break;
      }
    }
    return out;
  }, [refs, byNumber]);

  // Готовы, когда пришёл прогресс и разобраны все номера с отметками.
  return { items, ready: favReady && numbers.every((n) => resolved.has(n)), remove };
}
