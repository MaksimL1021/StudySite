'use client';

/**
 * Готовность номеров по граням для сетки «Номера»: по реальному скелету из сервиса
 * `content` (грани → id блоков) и реальным отметкам «пройдено» (namespace `works`,
 * id `<номер>:<слаг-грани>` — те же, что ставит страница номера).
 */

import { type Face } from './content-api';
import { useCourseSkeleton } from './course-skeleton';
import { useWorksDone } from './works-done';

const FACE_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];
const FACE_SHORT: Record<Face, string> = { kr: 'КР', dz: 'ДЗ', repeat: 'Повт', new: 'NEW' };

export interface FaceStat {
  key: Face;
  short: string;
  solved: number;
  total: number;
}

export function useNumberStats(courseId: string) {
  const works = useWorksDone(courseId);
  const { ready, blocksOf } = useCourseSkeleton(courseId);

  const statsFor = (cardId: string): FaceStat[] =>
    FACE_ORDER.map((face) => {
      const blocks = blocksOf(cardId, face);
      const solved = blocks.filter((b) => works.has(`${cardId}:${b}`)).length;
      return { key: face, short: FACE_SHORT[face], solved, total: blocks.length };
    });

  return { ready: ready && works.ready, statsFor };
}
