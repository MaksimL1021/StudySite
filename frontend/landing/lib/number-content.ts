'use client';

/**
 * Реальная структура одного номера из сервиса `content` (источник истины —
 * выгрузка Google Drive). Задачи группируются в грани (КР/ДЗ/NEW/Повторение) и
 * внутри грани в блоки по папке-грани из выгрузки (`gran_slug`): сколько блоков и
 * повторений на Диске, столько и показываем. Порядок блоков — натуральный по слагу
 * (кр1 < кр2 < кр10). Человекочитаемое название работы приходит из админки
 * (`content_blocks`, поле `blocks` ответа); работе без названия подпись считает
 * фронт по её грани.
 *
 * Прежний мок (`numbers-data`, `plan-data`) к действительности отношения не имеет;
 * страница номера строится только отсюда.
 */

import { useCallback, useEffect, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getNumberContent, type NumberDetail, type ContentTask, type Face } from './content-api';
import { ApiError } from './api';
import { REWORK_NUMBERS } from './numbers-data';

const FACE_ORDER: Face[] = ['kr', 'dz', 'new', 'repeat'];
/** Подпись работы, которой редактор не дал своего названия. Ничего не выдумываем:
 *  это род работы, а не тема. Если работ в грани несколько, к подписи добавляется
 *  порядковый номер («Повторение 2»), иначе она идёт как есть. */
const FACE_DEFAULT_TITLE: Record<Face, string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  new: 'Новый тип',
  repeat: 'Повторение',
};

/** Подпись одной работы без её задач: что показывать в названии и в пути. Её
 *  считает одно правило (`faceWorks`) и для страницы номера, и для «Плана», чтобы
 *  одна и та же работа нигде не называлась по-разному. */
export interface WorkLabel {
  id: string;
  /** Название работы: из админки (`content_blocks`), иначе подпись по умолчанию. */
  title: string;
  /** Подпись, которую работа получит, если редактор сотрёт своё название. Нужна
   *  форме переименования (показать, к чему вернётся) и пути повторений, где
   *  вид работы и есть подпись («Повторение 2»). */
  defaultTitle: string;
  /** Название задал редактор (а не подставил фронт) — админке надо различать, что
   *  правится: своё название или дефолт. */
  named: boolean;
  /** Есть ли в этой грани номера другие работы. От этого зависит путь: название
   *  работы в нём нужно, только когда работ несколько (см. `lib/work-path.ts`). */
  several: boolean;
}

/** Блок грани = одна папка-грань из выгрузки. `id` (слаг) стабилен в рамках номера
 *  и служит ключом отметки «пройдено». */
export interface NumberBlock extends WorkLabel {
  tasks: ContentTask[];
}

export interface NumberFace {
  face: Face;
  blocks: NumberBlock[];
}

// toFaces экспортирован отдельно — избранному (lib/favorites.ts) нужна та же
// группировка задач по грани/блоку для нескольких номеров сразу, не через хук.

/** Натуральное сравнение слагов, чтобы «кр10» шёл после «кр2», а не после «кр1». */
function compareNatural(a: string, b: string): number {
  return a.localeCompare(b, 'ru', { numeric: true });
}

/**
 * Подписи работ одной грани по их слагам: порядок натуральный, название из
 * админки (`named`: слаг → название), иначе подпись по умолчанию, у нескольких
 * работ с порядковым номером. Название висит на СЛАГЕ работы, а не на её позиции:
 * у №24 блоки сортируются «slidingwindow, линпр, мду, регулярки1, регулярки2,
 * сплиты», и привязка по индексу развесила бы темы не тем работам.
 */
export function faceWorks(face: Face, slugs: string[], named: Map<string, string>): WorkLabel[] {
  const sorted = [...slugs].sort(compareNatural);
  const several = sorted.length > 1;
  return sorted.map((slug, i) => {
    const title = named.get(slug);
    const defaultTitle = several
      ? `${FACE_DEFAULT_TITLE[face]} ${i + 1}`
      : FACE_DEFAULT_TITLE[face];
    return {
      id: slug,
      title: title ?? defaultTitle,
      defaultTitle,
      named: title !== undefined,
      several,
    };
  });
}

/**
 * Грани номера из ответа `content`. Принимает ответ ЦЕЛИКОМ, а не одни задачи:
 * названия работ едут рядом с задачами (`blocks`), и без них `faceWorks` молча
 * подставляет подписи по умолчанию. Так и было в «Избранном»: путь над задачей
 * называл работу «Классная работа 2», хотя редактор назвал её иначе.
 */
export function toFaces({ tasks, blocks }: Pick<NumberDetail, 'tasks' | 'blocks'>): NumberFace[] {
  const named = new Map(blocks.map((t) => [t.gran_slug, t.title]));
  const byFaceGran = new Map<Face, Map<string, ContentTask[]>>();
  for (const task of tasks) {
    if (task.face === null) continue;
    const grans = byFaceGran.get(task.face) ?? new Map<string, ContentTask[]>();
    const list = grans.get(task.gran_slug) ?? [];
    list.push(task);
    grans.set(task.gran_slug, list);
    byFaceGran.set(task.face, grans);
  }
  return FACE_ORDER.filter((face) => byFaceGran.has(face)).map((face) => {
    const grans = byFaceGran.get(face) ?? new Map<string, ContentTask[]>();
    const blocks: NumberBlock[] = faceWorks(face, [...grans.keys()], named).map((work) => ({
      ...work,
      tasks: (grans.get(work.id) ?? []).slice().sort((a, b) => a.subnumber - b.subnumber),
    }));
    return { face, blocks };
  });
}

// Контент номера статичный, а его запрос платит round-trip (фетч + хоп content→access).
// Держим уже загруженные номера в памяти на всю сессию: повторное открытие рисуется
// мгновенно из кэша, а сеть дёргается в фоне только чтобы освежить (stale-while-revalidate).
const contentCache = new Map<string, NumberFace[]>();

export function useNumberContent(courseId: string, number: string) {
  const cacheKey = `${courseId}:${number}`;
  const [faces, setFaces] = useState<NumberFace[] | null>(() => contentCache.get(cacheKey) ?? null);
  const [error, setError] = useState(false);
  // Счётчик попыток: кнопка «Повторить» на экране ошибки перезапускает эффект.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = getAccessToken();
    // Номер на переделке показываем пустым, как номер без задач (см. REWORK_NUMBERS).
    if (!token || REWORK_NUMBERS.has(number)) {
      setFaces([]);
      return;
    }
    let active = true;
    const cached = contentCache.get(cacheKey);
    // Есть кэш — показываем сразу и не гасим экран спиннером, обновимся молча.
    setFaces(cached ?? null);
    setError(false);
    getNumberContent(courseId, number, token)
      .then((detail) => {
        const next = toFaces(detail);
        contentCache.set(cacheKey, next);
        if (active) setFaces(next);
      })
      .catch((err: unknown) => {
        // 404 — это не сбой, а номер, в котором ещё нет ни одной задачи (напр. №23):
        // бэкенд честно отвечает «не найден», а экран должен показать пустую
        // таблицу, а не «проверь соединение». Ошибкой остаются только настоящие
        // сбои: сеть, упавший сервис, отозванный доступ.
        const empty = err instanceof ApiError && err.status === 404;
        if (empty) contentCache.set(cacheKey, []);
        if (!active) return;
        if (empty) setFaces([]);
        else if (!cached) setError(true);
      });
    return () => {
      active = false;
    };
  }, [courseId, number, cacheKey, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { faces, ready: faces !== null, error, reload };
}
