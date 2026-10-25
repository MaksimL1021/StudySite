'use client';

/**
 * Отметки «пройдено» на шагах маршрута «Плана»: КР/ДЗ номеров (`17:kr:0`),
 * Python-подблоки (`pysub:…`) и информационные блоки (`info:welcome`).
 *
 * Тонкий адаптер над общим прогрессом курса (namespace `plan`): то же множество
 * читают и «План», и страница информационного блока, поэтому отметка на странице
 * сразу видна на «Плане» и наоборот. Отдельно от `useWorksDone` (namespace `works`):
 * там отметки работ внутри номера, здесь — шаги маршрута.
 */

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

export function usePlanDone(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const done = flags.plan;

  const toggle = useCallback((id: string) => setFlag('plan', id, !done.has(id)), [setFlag, done]);

  return { done, ready, toggle };
}
