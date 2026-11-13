'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

import type { ContentTask } from '@/lib/content-api';
import { prepareCondition } from '@/lib/condition-md';
import { isAnswerCorrect, useTaskResults, type TaskResult } from '@/lib/task-check';
import { rehypeTexLite } from '@/lib/tex-lite';

import styles from './NumberScreen.module.css';

/**
 * Условие + кнопки/ответ одной задачи — общая разметка для разбора блока
 * (`BlockDetail` в NumberScreen) и карточки в «Избранном» (`FavoriteTaskCard`).
 * Раньше «Избранное» рисовало задачу заглушкой (STUB из старого мок-разбора);
 * вынесено сюда, чтобы обе карточки реально показывали одну и ту же задачу
 * одинаково и не разъезжались при правках.
 */

const svgBase = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Приложенный файл с входными данными (задачи, которые нужно решать программой). */
export function IconFileDownload() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
      <path d="M12 17v-6" />
      <path d="M9.5 14.5l2.5 2.5l2.5 -2.5" />
    </svg>
  );
}

/* Плагины держим на уровне модуля: новый массив на каждый рендер заставлял бы
   react-markdown пересобирать процессор разметки на каждую перерисовку. */
const COND_REMARK = [remarkGfm, remarkMath];
const COND_REHYPE = [rehypeTexLite];

/** Markdown условия: GFM-таблицы + формулы (`lib/tex-lite`, вместо KaTeX). Текст
 *  условия это расшифровка скриншота, а не markdown, поэтому перед разметкой он
 *  приводится к явным абзацам/спискам (`prepareCondition`). */
export function CondMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={COND_REMARK} rehypePlugins={COND_REHYPE}>
      {prepareCondition(children)}
    </ReactMarkdown>
  );
}

/** Разбивает условие на текст ДО таблицы, саму таблицу и текст ПОСЛЕ. Нужно, чтобы у
 *  «гибридной» задачи таблица и картинка-иллюстрация встали в одну строку, а интро и
 *  вопрос остались на всю ширину. Таблица — непрерывный блок строк, начинающихся с «|». */
export function splitAtTable(md: string): { before: string; table: string; after: string } {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => l.trim().startsWith('|'));
  if (start === -1) return { before: md, table: '', after: '' };
  let end = start;
  while (end + 1 < lines.length && lines[end + 1].trim().startsWith('|')) end++;
  return {
    before: lines.slice(0, start).join('\n').trim(),
    table: lines.slice(start, end + 1).join('\n'),
    after: lines
      .slice(end + 1)
      .join('\n')
      .trim(),
  };
}

/** Маркер места крупной картинки-иллюстрации ВНУТРИ текста условия (текст →
 *  картинка на всю ширину → текст), например №3: большой скриншот базы данных
 *  между вступлением и вопросом. В отличие от splitAtTable (компактная
 *  иллюстрация рядом с таблицей), тут картинка встаёт отдельным блоком. */
const FIGURE_MARKER = '[РИСУНОК]';
export function splitAtFigureMarker(md: string): { before: string; after: string } | null {
  const idx = md.indexOf(FIGURE_MARKER);
  if (idx === -1) return null;
  return {
    before: md.slice(0, idx).trim(),
    after: md.slice(idx + FIGURE_MARKER.length).trim(),
  };
}

/** Условие задачи: текст/таблица/картинка — какая ветка нужна, решает форма данных. */
export function TaskCondition({ task, index }: { task: ContentTask | undefined; index: number }) {
  const conditionRef = useRef<HTMLDivElement>(null);
  const protectedCondition = task?.face === 'dz' || task?.face === 'repeat';

  useEffect(() => {
    if (!protectedCondition) return;

    // Ловим и копирование выделения всей страницы (Ctrl/Cmd+A): событие
    // в этом случае приходит на body, а не на само условие.
    const preventCopy = (event: ClipboardEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, [contenteditable]:not([contenteditable="false"])')
      ) {
        return;
      }
      const condition = conditionRef.current;
      const selection = window.getSelection();
      if (!condition || !selection || selection.isCollapsed) return;
      for (let i = 0; i < selection.rangeCount; i++) {
        if (selection.getRangeAt(i).intersectsNode(condition)) {
          event.preventDefault();
          return;
        }
      }
    };
    document.addEventListener('copy', preventCopy);
    document.addEventListener('cut', preventCopy);
    return () => {
      document.removeEventListener('copy', preventCopy);
      document.removeEventListener('cut', preventCopy);
    };
  }, [protectedCondition]);

  if (!protectedCondition) return <TaskConditionBody task={task} index={index} />;

  return (
    <div
      ref={conditionRef}
      className={styles.condProtected}
      onCopy={(event) => event.preventDefault()}
      onCut={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      <TaskConditionBody task={task} index={index} />
    </div>
  );
}

function TaskConditionBody({ task, index }: { task: ContentTask | undefined; index: number }) {
  if (!task) return <p className={styles.condEmpty}>В этом блоке пока нет заданий.</p>;

  if (task.body_text && task.figure_url && splitAtFigureMarker(task.body_text)) {
    // Условие текстом, а посреди него — крупная картинка на всю ширину
    // (текст → картинка → текст), например №3: скриншот базы данных
    // между вступлением и вопросом.
    const { before, after } = splitAtFigureMarker(task.body_text)!;
    return (
      <div className={styles.condText}>
        {before && <CondMarkdown>{before}</CondMarkdown>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          /* key по задаче: без него React переиспользует тот же <img>, и браузер
             держит на экране картинку ПРЕДЫДУЩЕЙ задачи, пока грузится новая.
             Именно id, а не ссылка: ссылка подписанная и меняется при каждом
             запросе номера, перемонтировать картинку из-за этого незачем. */
          key={task.id}
          className={styles.condFigureFull}
          src={task.figure_url}
          alt={`Иллюстрация к задаче ${index + 1}`}
        />
        {after && <CondMarkdown>{after}</CondMarkdown>}
      </div>
    );
  }

  if (task.body_text && task.figure_url) {
    // Гибрид: интро и вопрос на всю ширину, а таблица и картинка-иллюстрация
    // (граф-схема/чертёж) стоят в одной строке — картинка на уровне таблицы,
    // справа от неё.
    const { before, table, after } = splitAtTable(task.body_text);
    return (
      <div className={`${styles.condText} ${styles.condHasFig}`}>
        {before && <CondMarkdown>{before}</CondMarkdown>}
        <div className={styles.tableRow}>
          {table && (
            <div className={styles.tableWrap}>
              <CondMarkdown>{table}</CondMarkdown>
            </div>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            /* key по задаче — см. комментарий у .condFigureFull выше. */
            key={task.id}
            className={styles.condFigure}
            src={task.figure_url}
            alt={`Иллюстрация к задаче ${index + 1}`}
          />
        </div>
        {after && <CondMarkdown>{after}</CondMarkdown>}
      </div>
    );
  }

  if (task.body_text) {
    // Условие только текстом (markdown), без иллюстрации.
    return (
      <div className={styles.condText}>
        <CondMarkdown>{task.body_text}</CondMarkdown>
      </div>
    );
  }

  // Текста условия нет — показываем скриншот задания. Ссылки может не быть только
  // при рассинхроне данных (нет ни текста, ни картинки), и лучше сказать об этом
  // словами, чем отрисовать битую картинку.
  if (!task.image_url) {
    return <p className={styles.condEmpty}>Условие задачи пока не загружено.</p>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={task.id}
      className={styles.condImg}
      src={task.image_url}
      alt={`Условие задачи ${index + 1}`}
    />
  );
}

/**
 * Кнопки скачивания входных данных и ответ. В КР, NEW и повторениях это «Показать
 * ответ» и сам ответ, в ДЗ ответ не показывается: ученик вводит свой и получает
 * «верно/неверно» (`AnswerCheck`). У задачи ДЗ без ответа в базе проверять не с
 * чем, там остаются одни файлы.
 */
export function TaskActions({
  task,
  index,
  open,
  onToggle,
}: {
  task: ContentTask | undefined;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  if (task?.face === 'dz') {
    if (task.answer !== null) {
      return <AnswerCheck key={task.id} task={task} answer={task.answer} />;
    }
    return task.file_url ? (
      <div className={styles.qActions}>
        <FileButtons task={task} />
      </div>
    ) : null;
  }
  return (
    <>
      <div className={styles.qActions}>
        {task && <FileButtons task={task} />}
        <button
          type="button"
          className={`${styles.revealBtn}${open ? ` ${styles.revealOpen}` : ''}`}
          aria-expanded={open}
          disabled={!task}
          onClick={onToggle}
        >
          {open ? 'Скрыть ответ' : 'Показать ответ'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>
      {open && task && (
        <div className={styles.answer}>
          <div className={`${styles.ansRow} ${styles.ansRowAnswer}`}>
            <span className={styles.ansLabel}>Ответ</span>
            <span className={styles.ansValue}>{task.answer ?? 'ответ пока не добавлен'}</span>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Ввод ответа задачи ДЗ. Итог пишется в прогресс (`useTaskResults`), поэтому
 * решённая задача и после перезагрузки стоит зелёной: поле закрыто, в нём ответ,
 * рядом «Решить заново». Ученик вводит ответ через пробел; у №25 и №27 ответ в
 * несколько строк, там вместо строки поле на эти строки (отправка Ctrl/Cmd+Enter).
 * Ключ компонента это id задачи: при переключении задачи ввод начинается с нуля.
 */
function AnswerCheck({ task, answer }: { task: ContentTask; answer: string }) {
  const results = useTaskResults();
  const saved = results.result(task.id);
  const [value, setValue] = useState('');
  // Итог проверки ИМЕННО того, что сейчас в поле: правка ввода его снимает.
  const [verdict, setVerdict] = useState<TaskResult | null>(null);

  const solved = saved === 'right';
  const shown: TaskResult | null = solved ? 'right' : verdict;
  const lines = answer.split('\n').length;

  const check = (e?: FormEvent) => {
    e?.preventDefault();
    if (solved || value.trim() === '') return;
    const right = isAnswerCorrect(value, answer);
    setVerdict(right ? 'right' : 'wrong');
    results.record(task.id, right);
  };
  const retry = () => {
    results.reset(task.id);
    setValue('');
    setVerdict(null);
  };
  const edit = (next: string) => {
    setValue(next);
    setVerdict(null);
  };

  const fieldClass = `${styles.ansInput}${shown === 'right' ? ` ${styles.ansInputRight}` : ''}${
    shown === 'wrong' ? ` ${styles.ansInputWrong}` : ''
  }`;
  // Решённую ранее задачу ученик открывает с пустым состоянием: показываем ответ.
  const fieldValue = solved && verdict !== 'right' ? answer : value;

  return (
    <form className={`${styles.qActions} ${styles.qActionsCheck}`} onSubmit={check}>
      <FileButtons task={task} />
      {lines > 1 ? (
        <textarea
          className={`${fieldClass} ${styles.ansArea}`}
          rows={Math.min(lines, 8)}
          value={fieldValue}
          readOnly={solved}
          placeholder="Ваш ответ, построчно"
          aria-label="Ваш ответ"
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) check();
          }}
        />
      ) : (
        <input
          className={fieldClass}
          value={fieldValue}
          readOnly={solved}
          placeholder="Ваш ответ"
          aria-label="Ваш ответ"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => edit(e.target.value)}
        />
      )}
      {solved ? (
        <button type="button" className={styles.revealBtn} onClick={retry}>
          Решить заново
        </button>
      ) : (
        <button type="submit" className={styles.checkBtn} disabled={value.trim() === ''}>
          Проверить
        </button>
      )}
      <span className={styles.verdictSlot} role="status">
        {shown === 'right' && (
          <span className={`${styles.verdict} ${styles.verdictRight}`}>
            <svg {...svgBase} strokeWidth={2.4} aria-hidden="true">
              <path d="M5 12l5 5L20 7" />
            </svg>
            Верно
          </span>
        )}
        {shown === 'wrong' && (
          <span className={`${styles.verdict} ${styles.verdictWrong}`}>
            <svg {...svgBase} strokeWidth={2.4} aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
            Неверно
          </span>
        )}
        {shown === null && saved === 'wrong' && (
          <span className={styles.verdictNote}>Прошлый ответ был неверным</span>
        )}
      </span>
    </form>
  );
}

/** Приложенные файлы с входными данными: одна кнопка или «А»/«Б» (№27). */
function FileButtons({ task }: { task: ContentTask }) {
  if (!task.file_url) return null;
  return (
    <>
      {task.file_url_b ? (
        // Два варианта входных данных (например №27) — подписанные кнопки «А»/«Б».
        <>
          <a
            href={task.file_url}
            download
            className={`${styles.fileBtn} ${styles.fileBtnLabeled}`}
            aria-label="Скачать файл с входными данными, вариант А"
          >
            <IconFileDownload />
            <span className={styles.fileBtnText}>А</span>
          </a>
          <a
            href={task.file_url_b}
            download
            className={`${styles.fileBtn} ${styles.fileBtnLabeled}`}
            aria-label="Скачать файл с входными данными, вариант Б"
          >
            <IconFileDownload />
            <span className={styles.fileBtnText}>Б</span>
          </a>
        </>
      ) : (
        <a
          href={task.file_url}
          download
          className={styles.fileBtn}
          aria-label="Скачать файл с входными данными"
        >
          <IconFileDownload />
        </a>
      )}
    </>
  );
}

/** Звезда «Избранного»: SVG отдельно, чтобы анимация вылета (flyToFavorites) могла
 *  склонировать ровно ту же разметку. */
export function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
    </svg>
  );
}
