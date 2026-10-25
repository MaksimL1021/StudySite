'use client';

import { useState } from 'react';
import Link from 'next/link';

import { type FavoriteTaskInfo } from '@/lib/favorites';
import { taskPath } from '@/lib/work-path';

/* Оформление карточки берём один в один у разбора работы (грань КР): бейдж задачи,
   звезда, условие, «Показать ответ» и ответ. Стили и рендер условия/ответа общие,
   из модуля разбора: одна задача должна выглядеть одинаково и в номере, и здесь,
   иначе две копии правил разъедутся при первой же правке. */
import q from '@/components/learn/numbers/NumberScreen.module.css';
import { StarIcon, TaskCondition, TaskActions } from '@/components/learn/numbers/TaskCondition';
import styles from './FavoriteTaskCard.module.css';

/**
 * Карточка отмеченной задачи в «Избранном». От карточки в разборе номера отличается
 * одним: путь стоит отдельной строкой-ссылкой наверху (в разборе он внутри
 * карточки), звезда всегда закрашена и снимает отметку. Сам путь обе карточки
 * строят одним модулем (`lib/work-path.ts`), иначе две копии правил разъедутся.
 */
export function FavoriteTaskCard({
  info,
  href,
  onUnstar,
}: {
  info: FavoriteTaskInfo;
  /** Ссылка в исходный блок грани, откуда задача отмечена. */
  href: string;
  onUnstar: () => void;
}) {
  const [open, setOpen] = useState(false);
  const path = taskPath(info.number, info.face, info.block, info.index);

  return (
    <article className={`${q.qCard}${open ? ` ${q.qCardOpen}` : ''}`}>
      <div className={styles.top}>
        <Link href={href} className={styles.path}>
          {path}
        </Link>
        <button
          type="button"
          className={`${q.favStar} ${q.favStarOn}`}
          aria-pressed="true"
          aria-label={`Убрать ${path} из избранного`}
          onClick={onUnstar}
        >
          <StarIcon />
        </button>
      </div>

      <div className={q.qRule} />
      <div className={q.qCond}>
        <TaskCondition task={info.task} index={info.index} />
      </div>
      <div className={q.qRule} />
      <TaskActions
        task={info.task}
        index={info.index}
        open={open}
        onToggle={() => setOpen((o) => !o)}
      />
    </article>
  );
}
