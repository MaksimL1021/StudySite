'use client';

/**
 * Проверка ответа в задачах ДЗ: «верно/неверно» вместо «Показать ответ».
 *
 * Сверка идёт в браузере: ответ и так приходит вместе с задачей (`task.answer`),
 * серверная проверка сейчас ничего бы не закрыла. Итог хранится в прогрессе курса
 * двумя отметками по id задачи: `solved` (решена верно) и `failed` (последняя
 * попытка неверная). По ним степпер красит засечки, как в упражнениях Python.
 */

import { useCallback } from 'react';

import { useCourseProgress } from './course-progress';

export type TaskResult = 'right' | 'wrong';

/* Метки частей ответа у №27 («А 110156 196632⏎Б 224871 273226»). Ученик может
   их не писать, поэтому, если они есть в ответе, выкидываем их с обеих сторон. */
const LABELS = new Set(['а', 'б', 'a', 'b']);

/**
 * Ответ как последовательность «слов»: чисел и буквенных кусков. Разделители не
 * важны: в базе один и тот же род ответа записан по-разному («70 | 71 141 | 72»,
 * «94___95_188___192», у №25 и №27 по паре чисел на строку), а ученик пишет через
 * пробел. Регистр не важен (№2: «zxwy»), десятичная запятая равна точке. Ведущие
 * нули НЕ срезаются: у кодов (№4, №8) «0110» и «110» это разные ответы.
 */
function answerTokens(raw: string): string[] {
  return (
    raw
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/(\d),(\d)/g, '$1.$2')
      .match(/-?[0-9a-zа-я.]+/g)
      ?.map((t) => t.replace(/^\.+|\.+$/g, ''))
      .filter((t) => t !== '' && t !== '-') ?? []
  );
}

/** Совпадает ли ответ ученика с ответом задачи (см. `answerTokens`). */
export function isAnswerCorrect(input: string, answer: string): boolean {
  let expected = answerTokens(answer);
  let given = answerTokens(input);
  if (expected.some((t) => LABELS.has(t))) {
    expected = expected.filter((t) => !LABELS.has(t));
    given = given.filter((t) => !LABELS.has(t));
  }
  return expected.length > 0 && expected.join(' ') === given.join(' ');
}

/** Итоги задач ДЗ: тонкий адаптер над общим прогрессом курса. */
export function useTaskResults() {
  const { flags, setFlag } = useCourseProgress();
  const { solved, failed } = flags;

  const result = useCallback(
    (id: string): TaskResult | null => (solved.has(id) ? 'right' : failed.has(id) ? 'wrong' : null),
    [solved, failed],
  );

  const record = useCallback(
    (id: string, right: boolean) => {
      if (right) {
        setFlag('solved', id, true);
        if (failed.has(id)) setFlag('failed', id, false);
      } else if (!failed.has(id)) {
        setFlag('failed', id, true);
      }
    },
    [setFlag, failed],
  );

  /** «Решить заново»: задача снова нетронутая, засечка серая. */
  const reset = useCallback(
    (id: string) => {
      if (solved.has(id)) setFlag('solved', id, false);
      if (failed.has(id)) setFlag('failed', id, false);
    },
    [setFlag, solved, failed],
  );

  return { result, record, reset };
}
