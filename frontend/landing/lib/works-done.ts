'use client';

/**
 * Ручная отметка «пройдено» на работах номера (любая грань — КР, ДЗ, Повторение,
 * NEW: на странице номера отметка одинаковая на всех), namespace `works`, id
 * отметки = id блока работы. Тонкий адаптер над общим прогрессом курса; та же
 * отметка считается в статистику граней на сетке «Номера» (`cardFaceStats`).
 */

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

export function useWorksDone(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const works = flags.works;

  const has = useCallback((id: string) => works.has(id), [works]);
  const toggle = useCallback(
    (id: string) => setFlag('works', id, !works.has(id)),
    [setFlag, works],
  );

  return { ready, has, toggle };
}
