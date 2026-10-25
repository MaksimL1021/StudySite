'use client';

/**
 * Скелет всех номеров курса из сервиса `content`: грани → id блоков (слаги
 * папок-граней). Грузится один раз; на его основе грид и «План» считают реальную
 * готовность (сколько блоков отмечено «пройдено» в namespace `works`, id
 * `<номер>:<слаг-грани>`). Общий примитив, чтобы не дублировать загрузку.
 */

import { useEffect, useState } from 'react';

import { getAccessToken } from './auth-api';
import { getSkeleton, type BlockTitle, type Face, type NumberSkeleton } from './content-api';
import { faceWorks, type WorkLabel } from './number-content';
import { REWORK_NUMBERS } from './numbers-data';

// Скелет статичен в рамках сессии, а от него зависит, куда ведёт клик по шапке
// номера в «Плане» (см. RouteVariants.tsx) — без кэша каждый заход на страницу
// заново ждал бы ответ, и клик в это окно норовил уйти не туда. Держим последний
// ответ на курс в памяти: повторный заход рисует сразу готовое, сеть дёргается в
// фоне только чтобы освежить (тот же приём, что и в number-content.ts).
const skeletonCache = new Map<string, NumberSkeleton[]>();

// Запросы скелета, которые уже в полёте. Потребителей у хука на одной странице
// двое («План» через plan-real и готовность граней через number-stats), они
// монтируются одновременно и до ответа кэш пуст — без этой карты каждый заход
// на «План» дёргал /content/skeleton дважды.
const skeletonInFlight = new Map<string, Promise<NumberSkeleton[]>>();

function loadSkeleton(courseId: string, token: string): Promise<NumberSkeleton[]> {
  const pending = skeletonInFlight.get(courseId);
  if (pending) return pending;
  const request = getSkeleton(courseId, token)
    .then((skeleton) => {
      skeletonCache.set(courseId, skeleton);
      return skeleton;
    })
    .finally(() => {
      skeletonInFlight.delete(courseId);
    });
  skeletonInFlight.set(courseId, request);
  return request;
}

/**
 * Редактор переименовал работу: кладём свежие названия номера в кэш скелета.
 * Иначе «План» (он берёт названия отсюда) до следующего обновления в фоне
 * показывал бы старое название, хотя номер и «Избранное» уже показывают новое.
 * `titles` — все названия номера, как их возвращает `saveBlockTitle`.
 */
export function updateSkeletonTitles(courseId: string, number: string, titles: BlockTitle[]): void {
  const cached = skeletonCache.get(courseId);
  if (!cached) return;
  skeletonCache.set(
    courseId,
    cached.map((n) => (n.id === number ? { ...n, blocks: titles } : n)),
  );
}

export function useCourseSkeleton(courseId: string) {
  const [skeleton, setSkeleton] = useState<NumberSkeleton[] | null>(
    () => skeletonCache.get(courseId) ?? null,
  );

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setSkeleton([]);
      return;
    }
    let active = true;
    const cached = skeletonCache.get(courseId);
    if (cached) setSkeleton(cached);
    loadSkeleton(courseId, token)
      .then((s) => {
        if (active) setSkeleton(s);
      })
      .catch(() => {
        if (active && !cached) setSkeleton([]);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  // Подписи работ считает то же правило, что и страница номера (`faceWorks`): тот же
  // порядок слагов и те же названия, так что «План» и номер называют работу одинаково.
  const byNumber = new Map<string, Map<Face, WorkLabel[]>>();
  for (const n of skeleton ?? []) {
    // Номер на переделке работ не отдаёт, как номер без задач (см. REWORK_NUMBERS).
    if (REWORK_NUMBERS.has(n.id)) continue;
    const named = new Map((n.blocks ?? []).map((b) => [b.gran_slug, b.title]));
    const faces = new Map<Face, WorkLabel[]>();
    for (const f of n.faces) faces.set(f.face, faceWorks(f.face, f.blocks, named));
    byNumber.set(n.id, faces);
  }

  /** Работы грани у номера с их подписями (пустой массив, если нет). */
  const worksOf = (number: string, face: Face): WorkLabel[] =>
    byNumber.get(number)?.get(face) ?? [];
  /** id блоков грани у номера (пустой массив, если нет). */
  const blocksOf = (number: string, face: Face): string[] => worksOf(number, face).map((w) => w.id);

  return { ready: skeleton !== null, blocksOf, worksOf };
}
