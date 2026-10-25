'use client';

/**
 * Ручные отметки «пройдено» на ПОДБЛОКАХ курса «Python с нуля» (страница
 * /learn/[courseId]/python), namespace `python`. Галочка на БЛОКЕ считается
 * автоматически, когда отмечены все его подблоки (см. isBlockComplete в
 * python-course) — это остаётся на клиенте. Тонкий адаптер над общим прогрессом.
 */

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

export function usePythonProgress(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const done = flags.python;

  const toggle = useCallback((id: string) => setFlag('python', id, !done.has(id)), [setFlag, done]);

  return { ready, done, toggle };
}
