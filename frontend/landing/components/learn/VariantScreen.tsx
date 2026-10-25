'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { normalizeTimecodes } from '@/lib/razbor';
import { useSolvedVariants } from '@/lib/use-solved-variants';
import { sourceLabel, useVariants } from '@/lib/variants';
import type { VariantRow } from '@/lib/variants-api';

import { KompegeBar } from './KompegeBar';
import numberStyles from './numbers/NumberScreen.module.css';
import { WorkMedia } from './numbers/WorkMedia';
import { WorkTitle } from './numbers/WorkTitle';
import { VideoPlayer, useRazborPosition } from './numbers/VideoPlayer';
import { VideoAdmin } from './VideoAdmin';

/** Подпись отметки: утверждение, которое ученик подтверждает галочкой. */
const DONE_LABEL = 'Вариант пройден';

/**
 * Страница варианта — устроена ровно как разбор классной работы: возврат, плеер
 * с таймкодами, под плеером название и отметка нижней строкой панели таймкодов. Блок «плеер + таймкоды + отметка» тот же самый
 * компонент (`WorkMedia`) и те же классы `NumberScreen.module.css`: макет всех
 * разборов курса должен совпадать буквально, правка одна на всех.
 *
 * Разбор снят не для всех вариантов: там, где файла нет, на месте плеера стоит
 * пунктирная рамка (тот же приём, что у работы без разбора), а панель таймкодов
 * остаётся пустой. Раскладка при этом не меняется.
 *
 * Сам вариант ученик решает на источнике, поэтому здесь нет ни таймера, ни
 * ввода ответов, ни автопроверки.
 *
 * Отметка живёт в том же множестве, что и галочка «решено» на плитке в списке
 * (`useSolvedVariants`, ключ `sfc:var:<курс>:solved`), то есть это одна и та же
 * отметка с двух сторон.
 *
 * Спека: Confluence «Под ключ · Раздел „Варианты"» → «Страница варианта».
 *
 * Витрина приезжает из сервиса `content` (её правит админка), поэтому вариант
 * ищем в общем контексте, а не в статике: пока список не пришёл, показываем
 * загрузку, а на неизвестный id говорим об этом словами. Раньше неизвестный id
 * отбивал серверный `notFound()`, но серверу теперь неоткуда знать список: он
 * платный и требует токен ученика.
 */
export function VariantScreen({ courseId, variantId }: { courseId: string; variantId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);
  const { items, ready, saveVideo, removeVideo, refresh } = useVariants();

  const v = items.find((x) => x.id === variantId);
  if (!v) {
    return (
      <div className={`container ${numberStyles.detail}`} aria-busy={!ready}>
        <Link href={`/learn/${courseId}/variants`} className={numberStyles.back}>
          ← К вариантам
        </Link>
        <p className={numberStyles.empty}>{ready ? 'Такого варианта нет' : 'Загрузка…'}</p>
      </div>
    );
  }

  return (
    <div className={`container ${numberStyles.detail}`}>
      {/* Возврат называет место назначения, как «← К номеру» в разборе работы. */}
      <Link href={`/learn/${courseId}/variants`} className={numberStyles.back}>
        ← К вариантам
      </Link>
      {v.video_url ? (
        <Razbor
          variant={v}
          videoUrl={v.video_url}
          isDone={solved.has(v.id)}
          onToggleDone={() => toggle(v.id)}
          onSourceExpired={refresh}
        />
      ) : (
        <NoRazbor variant={v} isDone={solved.has(v.id)} onToggleDone={() => toggle(v.id)} />
      )}

      {/* Разбор варианта заводится здесь же, где он виден: файл и таймкоды.
            Полоса та же, что под разбором работы номера. */}
      <VideoAdmin
        resetKey={v.id}
        hasVideo={v.video_url !== null}
        timecodes={v.timecodes}
        onSave={(draft, onProgress) => saveVideo(v.id, draft, onProgress)}
        onDelete={() => removeVideo(v.id)}
      />

      {/* Сам вариант решается на источнике: одна длинная плашка под видео. */}
      <KompegeBar href={v.source_url} text={sourceLabel(v.source_url)} />
    </div>
  );
}

/**
 * Заголовок под плеером, как у разбора работы номера: вместо цифры номера
 * крупно учебный год, жирно чей вариант (раздел витрины), под ним его название.
 */
function variantTitle(v: VariantRow) {
  // Инициал не отрываем от фамилии на переносе: «Л. Шастина», а не «Л.» в конце строки.
  const section = v.section.replace(/(^|\s)([А-ЯЁA-Z]\.)\s/g, '$1$2\u00A0');
  return <WorkTitle accent={v.year} spoken={`${v.year}. `} name={section} sub={v.name} wide />;
}

/** Вариант с нашим разбором: плеер, таймкоды и отметка. */
function Razbor({
  variant,
  videoUrl,
  isDone,
  onToggleDone,
  onSourceExpired,
}: {
  variant: VariantRow;
  /** Подписанная ссылка на файл разбора — отдельным пропом, потому что сюда
   *  попадают только варианты, у которых она есть. */
  videoUrl: string;
  isDone: boolean;
  onToggleDone: () => void;
  /** Ссылка на файл протухла: перезапросить витрину со свежими ссылками. */
  onSourceExpired: () => Promise<void>;
}) {
  // Позиция разбора: клик по таймкоду перематывает видео (как в разборе работы),
  // а подсветку строки двигает само воспроизведение.
  // Метки чистим на входе (порядок, повторы, опечатки в старых данных): плеер и
  // панель таймкодов берут один и тот же список, индекс главы у них общий.
  const timecodes = useMemo(() => normalizeTimecodes(variant.timecodes), [variant.timecodes]);
  const { at, setAt, seek, seekTo } = useRazborPosition(timecodes);
  return (
    <WorkMedia
      cover={
        <VideoPlayer
          src={videoUrl}
          label={`Видео разбора варианта «${variant.name}»`}
          chapters={timecodes}
          seek={seek}
          onChapterChange={setAt}
          onSourceExpired={onSourceExpired}
        />
      }
      coverFits
      videoLabel={`Видео разбора: ${variant.name}, позиция ${timecodes[at]?.time ?? '00:00'}`}
      timecodes={timecodes.map((t) => ({ tc: t.time, label: t.label }))}
      at={at}
      onSeek={seekTo}
      title={variantTitle(variant)}
      doneLabel={DONE_LABEL}
      isDone={isDone}
      onToggleDone={onToggleDone}
    />
  );
}

/**
 * Вариант без нашего разбора: страница та же до пикселя (плеер и название
 * слева, панель «Таймкоды» с отметкой справа), но плеер обведён пунктиром и говорит, что
 * разбора нет, а панель таймкодов стоит пустой. Пунктир тот же, что у работы без
 * разбора: пустое место в курсе выглядит одинаково.
 */
function NoRazbor({
  variant,
  isDone,
  onToggleDone,
}: {
  variant: VariantRow;
  isDone: boolean;
  onToggleDone: () => void;
}) {
  return (
    <WorkMedia
      blank={{ videoNote: 'Видео-разбора этого варианта нет' }}
      title={variantTitle(variant)}
      doneLabel={DONE_LABEL}
      isDone={isDone}
      onToggleDone={onToggleDone}
    />
  );
}
