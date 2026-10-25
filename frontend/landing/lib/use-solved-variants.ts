'use client';

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

/**
 * Per-user «решено» state for variant tiles (namespace `variants`). Manual tick
 * only (no auto-check), per spec «Под ключ · Раздел „Варианты"». Thin adapter over
 * the shared course progress; the set is keyed by the variant `id`.
 */
export function useSolvedVariants(_courseId: string) {
  const { flags, setFlag } = useCourseProgress();
  const solved = flags.variants;

  const toggle = useCallback(
    (id: string) => setFlag('variants', id, !solved.has(id)),
    [setFlag, solved],
  );

  return { solved, toggle };
}
