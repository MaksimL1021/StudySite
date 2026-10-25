'use client';

/**
 * Готовность «Плана» по РЕАЛЬНЫМ данным (вариант A): КР/ДЗ берём из скелета сервиса
 * `content` (реальные блоки номера) и отмечаем в namespace `works` по ключу
 * `<номер>:<слаг-грани>` — те же отметки, что на странице номера и в гриде.
 *
 * Авторская структура маршрута (порядок номеров, рубежи баллов, целевой балл)
 * остаётся из `plan-data`: это курикулум, его источник — будущая админка. Python —
 * отдельная система (namespace `python`), считаем как раньше по `pySubblocks`.
 */

import { type Face } from './content-api';
import { useCourseSkeleton } from './course-skeleton';
import { pyCourseId, pySubblocks } from './plan-data';
import { usePythonProgress } from './use-python-progress';
import { useWorksDone } from './works-done';

/** Объём по категориям (для кольца готовности и линейки объёма). */
export interface PlanTotals {
  num: number;
  kr: number;
  dz: number;
  py: number;
}

/** Сколько номеров ЕГЭ в карточке: «19-21» — три задания экзамена, остальные по
 *  одному. Прогресс-бар считает номера экзамена, а не карточки маршрута. */
function examNumbers(card: string): number {
  const [from, to] = card.split('-').map(Number);
  return to ? to - from + 1 : 1;
}

export function useRealPlan(courseId: string) {
  const works = useWorksDone(courseId);
  const { ready: skReady, blocksOf, worksOf } = useCourseSkeleton(courseId);
  const { done: pyDone, ready: pyReady } = usePythonProgress(courseId);

  const workKey = (number: string, slug: string) => `${number}:${slug}`;
  const blockDone = (number: string, slug: string) => works.has(workKey(number, slug));
  const faceDoneCount = (number: string, face: Face) =>
    blocksOf(number, face).filter((slug) => blockDone(number, slug)).length;

  /** Номер выполнен = отмечены ВСЕ его реальные КР и ДЗ (и есть хотя бы что отмечать). */
  const numberDone = (number: string): boolean => {
    const kr = blocksOf(number, 'kr');
    const dz = blocksOf(number, 'dz');
    if (kr.length === 0 && dz.length === 0) return false;
    return (
      kr.every((slug) => blockDone(number, slug)) && dz.every((slug) => blockDone(number, slug))
    );
  };

  const pyDoneCount = (number: string) =>
    pySubblocks(number).filter((_, i) => pyDone.has(pyCourseId(number, i))).length;

  /** Итоги по набору номеров. `done=false` — рекомендованный объём (всё), `true` —
   *  сколько выполнено. `python` выключает категорию Python у курсов без него. */
  const totals = (numbers: string[], done: boolean, python: boolean): PlanTotals => {
    const acc: PlanTotals = { num: 0, kr: 0, dz: 0, py: 0 };
    for (const number of numbers) {
      if (done) {
        acc.num += numberDone(number) ? examNumbers(number) : 0;
        acc.kr += faceDoneCount(number, 'kr');
        acc.dz += faceDoneCount(number, 'dz');
        acc.py += python ? pyDoneCount(number) : 0;
      } else {
        acc.num += examNumbers(number);
        acc.kr += blocksOf(number, 'kr').length;
        acc.dz += blocksOf(number, 'dz').length;
        acc.py += python ? pySubblocks(number).length : 0;
      }
    }
    return acc;
  };

  return {
    ready: skReady && works.ready && pyReady,
    blocksOf,
    worksOf,
    workKey,
    blockDone,
    faceDoneCount,
    numberDone,
    totals,
    works,
  };
}
