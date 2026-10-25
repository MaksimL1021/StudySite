'use client';

import Link from 'next/link';
import { useState } from 'react';

import type { InfoBlock } from '@/lib/info-blocks';
import { usePlanDone } from '@/lib/plan-done';

import { WorkMedia } from '../numbers/WorkMedia';
import { WorkTitle } from '../numbers/WorkTitle';
import numberStyles from '../numbers/NumberScreen.module.css';
import { InfoCover } from './InfoCover';

/**
 * Страница информационного блока маршрута (приветствие, установка ПО, прощание).
 * Устроена как разбор работы, но короче: возврат в «План», плеер с обложкой,
 * под ним название блока и подпись (как у работы, только без цифры), панель таймкодов и
 * отметка «пройдено» нижней строкой панели. Карточки задачи и степпера тут нет:
 * блок не про задачи, а про одно видео.
 *
 * Блок «плеер + таймкоды + отметка» — общий с разбором работы (`WorkMedia`),
 * поэтому и классы берём из `NumberScreen.module.css`: макет обеих страниц
 * должен совпадать буквально.
 *
 * Отметка живёт в множестве маршрута (`usePlanDone`, ключ `sfc:plan:<курс>:done`),
 * то есть галочка здесь и галочка на карточке блока в «Плане» — одна и та же.
 */
export function InfoScreen({ courseId, block }: { courseId: string; block: InfoBlock }) {
  // Позиция плеера: клик по таймкоду перематывает видео (настоящий плеер получит `at`).
  const [at, setAt] = useState(0);
  const { done, toggle } = usePlanDone(courseId);

  // Сетка та же, что у работы и варианта: сверху возврат, под ним плеер, без
  // центрирования по высоте экрана (с ним блок уезжал под шапку вместе с возвратом).
  return (
    <div className={`container ${numberStyles.detail}`}>
      {/* Возврат называет место назначения, как «← К номеру» в разборе работы. */}
      <Link href={`/learn/${courseId}`} className={numberStyles.back}>
        ← К плану
      </Link>
      <WorkMedia
        cover={<InfoCover block={block} />}
        videoLabel={`Видео: ${block.title}, позиция ${block.timecodes[at].tc}`}
        timecodes={block.timecodes}
        at={at}
        onSeek={setAt}
        title={<WorkTitle name={block.title} sub={block.lead} />}
        doneLabel={block.doneLabel}
        isDone={done.has(block.id)}
        onToggleDone={() => toggle(block.id)}
      />
    </div>
  );
}
