'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { PyQuizTask } from '@/lib/python-quiz';
import {
  EMPTY_DRAFT as EMPTY,
  loadQuizDrafts,
  saveQuizDrafts,
  type PyQuizResult,
  type QuizDraft as Draft,
} from '@/lib/python-quiz-state';

import { PyCodeTask } from './PyCodeTask';

import styles from './PyQuiz.module.css';

export type { PyQuizResult };

const KIND_HINT: Record<PyQuizTask['kind'], string> = {
  single: 'Выберите один ответ',
  multi: 'Выберите все правильные ответы',
  input: 'Впишите ответ',
  code: 'Напишите программу',
};

/** Свой ответ сравниваем без пробелов по краям и без лишних пробелов внутри. */
function normalize(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

function isRight(task: PyQuizTask, d: Draft): boolean {
  if (task.kind === 'input') return normalize(d.value) === normalize(task.answer ?? '');
  return (task.options ?? []).every((o, i) => o.correct === d.picked.includes(i));
}

/**
 * Блок «Задачи» в конце параграфа: степпер по задачам (как на странице номера, но
 * засечки окрашены итогом: решённые зелёные, с ошибкой розовые) и карточка активной
 * задачи. Три типа: один ответ, несколько ответов, свой ответ. После проверки
 * показываем только «Верно» или «Неверно», правильный ответ не раскрываем.
 *
 * Итоги (`results`) живут в PythonScreen: по ним же считается «задачи n/k» в
 * «Содержании». Черновики ответов — здесь. И те и другие переживают перезагрузку
 * и переход между параграфами (`lib/python-quiz-state.ts`, localStorage).
 * Markdown условия и вариантов рисует `renderMd` (PyMarkdown параграфа), как в
 * MethodTabs.
 */
export function PyQuiz({
  courseId,
  tasks,
  results,
  onResult,
  renderMd,
}: {
  courseId: string;
  tasks: PyQuizTask[];
  results: Readonly<Record<string, PyQuizResult>>;
  /** `null` — задачу сбросили: она снова нетронутая, как до первой проверки. */
  onResult: (id: string, result: PyQuizResult | null) => void;
  renderMd: (md: string) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  // Черновики читаем ленивым инициализатором: иначе первый кадр всегда пустой,
  // и набранный ответ мигал бы при каждом открытии параграфа.
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => loadQuizDrafts(courseId));

  useEffect(() => {
    saveQuizDrafts(courseId, drafts);
  }, [courseId, drafts]);

  const task = tasks[index];
  const draft = drafts[task.id] ?? EMPTY;
  const isInput = task.kind === 'input';
  const verdict = draft.checked ? (isRight(task, draft) ? 'right' : 'wrong') : null;
  const canCheck = isInput ? normalize(draft.value) !== '' : draft.picked.length > 0;

  const update = (patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [task.id]: { ...(prev[task.id] ?? EMPTY), ...patch } }));

  const pick = (i: number) => {
    if (draft.checked) return;
    if (task.kind === 'single') update({ picked: [i] });
    else
      update({
        picked: draft.picked.includes(i)
          ? draft.picked.filter((p) => p !== i)
          : [...draft.picked, i],
      });
  };

  const check = () => {
    if (!canCheck || draft.checked) return;
    update({ checked: true, again: false });
    onResult(task.id, isRight(task, draft) ? 'right' : 'wrong');
  };

  // «Попробовать ещё раз» / «Решить заново»: задача возвращается в то состояние,
  // в котором её не трогали. Снимается и ответ, и итог: засечка в степпере снова
  // серая, а «упражнения n/k» в «Содержании» перестают её считать. Иначе
  // «начать сначала» начинало не сначала: задача оставалась помеченной.
  const reset = () => {
    update({ picked: [], value: '', checked: false, runs: null, again: false });
    onResult(task.id, null);
  };

  // Поле «свой ответ» после «Неверно» не блокируется: правка снимает вердикт, ответ
  // остаётся в поле, и его можно проверить заново.
  const edit = (value: string) =>
    update(verdict === 'wrong' ? { value, checked: false } : { value });

  const optionClass = (i: number) => {
    const on = draft.picked.includes(i);
    if (!on) return styles.option;
    if (verdict === 'right') return `${styles.option} ${styles.optionRight}`;
    if (verdict === 'wrong') return `${styles.option} ${styles.optionWrong}`;
    return `${styles.option} ${styles.optionPicked}`;
  };

  return (
    <>
      <div className={styles.head}>
        <h2 className={styles.title}>Упражнения</h2>
      </div>

      <Stepper
        count={tasks.length}
        index={index}
        results={tasks.map((t) => results[t.id])}
        onSelect={setIndex}
      />

      <article className={styles.card}>
        <div className={styles.top}>
          <span className={styles.badge}>Задача {index + 1}</span>
          <span className={styles.kind}>{KIND_HINT[task.kind]}</span>
        </div>
        <div className={styles.rule} />

        {/* Задача «код» рисует условие, редактор, проверку и результаты сама. */}
        {task.kind === 'code' ? (
          <div className={styles.body} key={task.id}>
            <PyCodeTask
              task={task}
              code={draft.code ?? task.starter ?? ''}
              onCode={(code) => update({ code, again: draft.runs !== null })}
              runs={draft.runs}
              again={draft.again}
              onRuns={(runs) => update({ runs, again: false })}
              onReset={reset}
              onResult={(right) => onResult(task.id, right ? 'right' : 'wrong')}
              onNext={index < tasks.length - 1 ? () => setIndex(index + 1) : undefined}
              renderMd={renderMd}
            />
          </div>
        ) : (
          <>
            {/* key: у новой задачи свой markdown, вкладки и копирование не путаются */}
            <div className={styles.body} key={task.id}>
              <div className={styles.prompt}>{renderMd(task.prompt)}</div>

              {isInput ? (
                <input
                  className={`${styles.input}${
                    verdict === 'right'
                      ? ` ${styles.inputRight}`
                      : verdict === 'wrong'
                        ? ` ${styles.inputWrong}`
                        : ''
                  }`}
                  type="text"
                  value={draft.value}
                  readOnly={verdict === 'right'}
                  onChange={(e) => edit(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') check();
                  }}
                  placeholder="Ваш ответ"
                  aria-label={`Ответ на задачу ${index + 1}`}
                  autoComplete="off"
                  spellCheck={false}
                />
              ) : (
                <div
                  className={styles.options}
                  role={task.kind === 'single' ? 'radiogroup' : 'group'}
                  aria-label={`Варианты ответа на задачу ${index + 1}`}
                >
                  {(task.options ?? []).map((o, i) => (
                    // label, а не button: в варианте бывает карточка кода со своей кнопкой
                    // «Скопировать», а кнопку в кнопку класть нельзя.
                    <label key={i} className={optionClass(i)}>
                      <input
                        className={styles.native}
                        type={task.kind === 'single' ? 'radio' : 'checkbox'}
                        name={task.id}
                        checked={draft.picked.includes(i)}
                        disabled={draft.checked}
                        onChange={() => pick(i)}
                      />
                      <span
                        className={`${styles.mark}${task.kind === 'multi' ? ` ${styles.markSquare}` : ''}`}
                        aria-hidden="true"
                      />
                      <span className={styles.optionText}>{renderMd(o.text)}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.rule} />
            <div className={styles.actions}>
              {verdict === null ? (
                <button
                  type="button"
                  className={styles.checkBtn}
                  onClick={check}
                  disabled={!canCheck}
                >
                  Проверить
                </button>
              ) : (
                <>
                  <span
                    className={`${styles.verdict} ${verdict === 'right' ? styles.verdictRight : styles.verdictWrong}`}
                    role="status"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d={verdict === 'right' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'}
                      />
                    </svg>
                    {verdict === 'right' ? 'Верно' : 'Неверно'}
                  </span>
                  {verdict === 'right' ? (
                    // Решённую задачу можно пройти заново: тихая ссылка рядом с «Верно»,
                    // чтобы не спорить с главной кнопкой «Следующая задача».
                    <button type="button" className={styles.againBtn} onClick={reset}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
                        <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
                      </svg>
                      Решить заново
                    </button>
                  ) : null}
                  {verdict === 'wrong' ? (
                    <button type="button" className={styles.retryBtn} onClick={reset}>
                      Попробовать ещё раз
                    </button>
                  ) : index < tasks.length - 1 ? (
                    <button
                      type="button"
                      className={styles.nextBtn}
                      onClick={() => setIndex(index + 1)}
                    >
                      Следующая задача
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </button>
                  ) : null}
                </>
              )}
            </div>
          </>
        )}
      </article>
    </>
  );
}

/**
 * Степпер по задачам — копия Stepper со страницы номера (NumberScreen.tsx): шкала
 * засечек, бегунок с номером едет к выбранной задаче с приседанием. Отличие одно:
 * засечка окрашена итогом задачи.
 */
function Stepper({
  count,
  index,
  results,
  onSelect,
}: {
  count: number;
  index: number;
  results: (PyQuizResult | undefined)[];
  onSelect: (i: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const prevIndex = useRef(index);
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    // Ширина читалки меняется и без ресайза окна (сворачивание «Содержания»),
    // поэтому следим за самим треком.
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => setResizeTick((t) => t + 1));
    ro.observe(track);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const tick = track.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!tick) return;
    const animate = prevIndex.current !== index;
    const tr = track.getBoundingClientRect();
    const kr = tick.getBoundingClientRect();
    if (!animate) thumb.style.transition = 'none';
    thumb.style.left = `${kr.left - tr.left - 3}px`;
    thumb.style.width = `${kr.width + 6}px`;
    if (!animate) {
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.classList.remove(styles.flow);
      void thumb.offsetWidth; // рестарт keyframe-анимации приседания
      thumb.classList.add(styles.flow);
    }
    prevIndex.current = index;
  }, [index, count, resizeTick]);

  return (
    <div className={styles.carousel}>
      <div className={styles.step}>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === 0}
          onClick={() => onSelect(index - 1)}
          aria-label="Предыдущая задача"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div className={styles.stepTrack} ref={trackRef}>
          {Array.from({ length: count }, (_, k) => (
            <button
              key={k}
              type="button"
              className={`${styles.stepTick}${
                results[k] === 'right'
                  ? ` ${styles.tickRight}`
                  : results[k] === 'wrong'
                    ? ` ${styles.tickWrong}`
                    : ''
              }`}
              data-i={k}
              onClick={() => onSelect(k)}
              aria-label={`Задача ${k + 1}${
                results[k] === 'right' ? ', решена' : results[k] === 'wrong' ? ', ошибка' : ''
              }`}
            >
              <span className={styles.stepNum}>{k + 1}</span>
            </button>
          ))}
          <div className={styles.stepThumb} ref={thumbRef}>
            {index + 1}
          </div>
        </div>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === count - 1}
          onClick={() => onSelect(index + 1)}
          aria-label="Следующая задача"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
