'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { normalizeOutput, pythonLoaded, runPython } from '@/lib/py-runner';
import type { PyQuizTask } from '@/lib/python-quiz';
import type { TestRun } from '@/lib/python-quiz-state';

import { highlightPython } from './pyHighlight';

import styles from './PyCodeTask.module.css';
import quizStyles from './PyQuiz.module.css';

export type { TestRun };

/** Сколько строк у редактора без кода: дальше он растёт вместе с кодом. */
const MIN_LINES = 5;
const INDENT = '    ';

/**
 * Задача «код» в блоке «Упражнения» (вариант C макета): условие с таблицей примеров,
 * редактор с подсветкой IDLE, одна кнопка «Проверить» и результаты по тестам.
 * Проверка идёт в браузере (`lib/py-runner.ts`, Pyodide), база не участвует.
 *
 * Код ученика и результаты прогона живут в PyQuiz (`code` / `runs`), чтобы не
 * теряться при переходе между задачами и при перезагрузке страницы. Кнопки
 * повторяют остальные задачи: «Попробовать ещё раз» (или «Решить заново» рядом
 * с «Верно») возвращает задачу в нетронутое состояние, код при этом остаётся в
 * редакторе. После «Неверно» редактор не блокируется: правка кода (`again`)
 * снимает вердикт, прошлые результаты остаются бледными подсказкой, а кнопка
 * снова «Проверить».
 */
export function PyCodeTask({
  task,
  code,
  onCode,
  runs,
  again,
  onRuns,
  onReset,
  onResult,
  onNext,
  renderMd,
}: {
  task: PyQuizTask;
  code: string;
  onCode: (code: string) => void;
  runs: TestRun[] | null;
  /** Код правят после «Неверно»: результаты устарели и ждут перепроверки. */
  again: boolean;
  onRuns: (runs: TestRun[] | null) => void;
  /** «Попробовать ещё раз» / «Решить заново»: снять и результаты, и итог задачи. */
  onReset: () => void;
  onResult: (right: boolean) => void;
  /** «Следующая задача» после верного решения; у последней задачи её нет. */
  onNext?: () => void;
  renderMd: (md: string) => ReactNode;
}) {
  const tests = task.tests ?? [];
  const examples = tests.filter((t) => t.example);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);

  const passed = runs ? runs.filter((r) => r.pass).length : 0;
  const verdict = runs && !again ? (passed === runs.length ? 'right' : 'wrong') : null;

  const check = async () => {
    if (running || verdict || code.trim() === '') return;
    setRunning(true);
    setLoading(!pythonLoaded());
    const out: TestRun[] = [];
    let fatal: string | null = null;
    for (const t of tests) {
      const expected = normalizeOutput(t.output);
      // После таймаута остальные тесты не гоняем: они упали бы так же, только дольше.
      if (fatal) {
        out.push({
          input: t.input,
          expected,
          got: '',
          error: `Не запускался. ${fatal}`,
          pass: false,
        });
        continue;
      }
      const r = await runPython(code, t.input, task.inputFile);
      setLoading(false);
      if (r.fatal) fatal = r.error;
      const got = normalizeOutput(r.stdout);
      out.push({
        input: t.input,
        expected,
        got,
        error: r.error,
        pass: !r.error && got === expected,
      });
    }
    onRuns(out);
    setRunning(false);
    onResult(out.every((r) => r.pass));
  };

  return (
    <>
      <div className={styles.prompt}>{renderMd(task.prompt)}</div>

      {examples.length ? (
        <div className={styles.examples}>
          <div className={styles.exHead}>
            <span>{task.inputFile ? `Файл ${task.inputFile}` : 'Входные данные'}</span>
            <span>Выходные данные</span>
          </div>
          {examples.map((t, i) => (
            <div className={styles.exRow} key={i}>
              <pre className={styles.exIn}>{t.input}</pre>
              <pre className={styles.exOut}>{t.output}</pre>
            </div>
          ))}
        </div>
      ) : null}

      <CodeEditor
        code={code}
        starter={task.starter ?? ''}
        locked={running || verdict === 'right'}
        onChange={onCode}
        onSubmit={check}
      />

      <div className={styles.actions}>
        {verdict === null ? (
          <>
            <button
              type="button"
              className={styles.checkBtn}
              onClick={check}
              disabled={running || code.trim() === ''}
            >
              {running ? 'Проверяем…' : 'Проверить'}
            </button>
            {loading ? (
              <span className={styles.hint} role="status">
                Загружаем Python, первый запуск займёт несколько секунд
              </span>
            ) : null}
          </>
        ) : (
          <>
            <span
              className={`${styles.verdict} ${verdict === 'right' ? styles.verdictRight : styles.verdictWrong}`}
              role="status"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={verdict === 'right' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
              </svg>
              {verdict === 'right' ? 'Верно' : 'Неверно'}
            </span>
            {verdict === 'right' ? (
              <button type="button" className={quizStyles.againBtn} onClick={onReset}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
                  <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
                </svg>
                Решить заново
              </button>
            ) : null}
            {verdict === 'wrong' ? (
              <button type="button" className={quizStyles.retryBtn} onClick={onReset}>
                Попробовать ещё раз
              </button>
            ) : onNext ? (
              <button type="button" className={quizStyles.nextBtn} onClick={onNext}>
                Следующая задача
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            ) : null}
          </>
        )}
      </div>

      {runs ? (
        <Results runs={runs} passed={passed} inputFile={task.inputFile} stale={again} />
      ) : null}
    </>
  );
}

/** Результаты проверки: счётчик, полоска по тестам и список; упавшие раскрыты. */
function Results({
  runs,
  passed,
  inputFile,
  stale,
}: {
  runs: TestRun[];
  passed: number;
  inputFile?: string;
  /** Код уже поправили: это результаты прошлой проверки. */
  stale: boolean;
}) {
  return (
    <section
      className={stale ? `${styles.results} ${styles.resultsStale}` : styles.results}
      aria-label={stale ? 'Результаты прошлой проверки' : 'Результаты проверки'}
    >
      <div className={styles.resHead}>
        <span className={styles.resTitle}>
          {stale ? 'Результаты прошлой проверки' : 'Результаты проверки'}
        </span>
        <span className={styles.resCount}>
          {passed} <span>/ {runs.length}</span>
        </span>
      </div>
      <div className={styles.resBar} aria-hidden="true">
        {runs.map((r, i) => (
          <span key={i} className={r.pass ? styles.barPass : styles.barFail} />
        ))}
      </div>
      <ol className={styles.resList}>
        {runs.map((r, i) => (
          <li key={i} className={r.pass ? styles.test : `${styles.test} ${styles.testFail}`}>
            <div className={styles.testRow}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={r.pass ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
              </svg>
              <span className={styles.testName}>Тест {i + 1}</span>
              <span className={styles.testStatus}>
                {r.pass ? 'пройден' : r.error ? 'ошибка' : 'неверный ответ'}
              </span>
            </div>
            {r.pass ? null : (
              <div className={styles.testDetail}>
                <div>
                  <span className={styles.detailLabel}>
                    {inputFile ? `Файл ${inputFile}` : 'Ввод'}
                  </span>
                  <pre className={styles.detailIn}>{r.input || ' '}</pre>
                </div>
                <div>
                  <span className={styles.detailLabel}>Ожидалось</span>
                  <pre className={styles.detailExpected}>{r.expected || ' '}</pre>
                </div>
                <div>
                  <span className={styles.detailLabel}>{r.error ? 'Ошибка' : 'Ваш вывод'}</span>
                  <pre className={styles.detailGot}>{r.error ?? (r.got || '(пусто)')}</pre>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Редактор кода: прозрачная textarea поверх подсвеченного <pre> (один шрифт и
 * одни отступы, поэтому каретка ложится ровно на буквы). Без кода в нём
 * MIN_LINES строк, каждая новая строка раздвигает блок вниз. Tab вставляет
 * 4 пробела, Enter сохраняет отступ строки (и добавляет его после `:`),
 * Ctrl/Cmd+Enter запускает проверку. Кнопка сброса возвращает `starter`
 * (заготовку задачи, у задач без неё это пустой редактор). `locked`: идёт
 * проверка или задача решена, код только для чтения до «Решить заново».
 */
function CodeEditor({
  code,
  starter,
  locked,
  onChange,
  onSubmit,
}: {
  code: string;
  starter: string;
  locked: boolean;
  onChange: (code: string) => void;
  onSubmit: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const lines = Math.max(MIN_LINES, code.split('\n').length);

  // insertText через execCommand: так правка попадает в историю, и Cmd+Z работает.
  const insert = (text: string) => {
    const el = ref.current;
    if (!el) return;
    if (!document.execCommand('insertText', false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
      onChange(el.value);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      insert(INDENT);
    } else if (e.key === 'Enter') {
      const before = el.value.slice(0, el.selectionStart);
      const line = before.slice(before.lastIndexOf('\n') + 1);
      const indent = line.match(/^ */)![0] + (/:\s*$/.test(line) ? INDENT : '');
      if (!indent) return;
      e.preventDefault();
      insert('\n' + indent);
    }
  };

  return (
    <div className={styles.editor}>
      <div className={styles.editorBar}>
        <span>Ваше решение</span>
        <button
          type="button"
          className={styles.resetBtn}
          aria-label={starter ? 'Вернуть заготовку' : 'Очистить код'}
          title={starter ? 'Вернуть заготовку' : 'Очистить код'}
          onClick={() => onChange(starter)}
          disabled={locked || code === starter}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
            <path d="M4 4v4.5h4.5" />
          </svg>
        </button>
      </div>
      <div className={styles.editorBody}>
        <div className={styles.gutter} aria-hidden="true">
          {Array.from({ length: lines }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <div className={styles.scroll}>
          <div className={styles.stack} style={{ minHeight: `calc(${lines} * var(--lh) + 28px)` }}>
            {/* Хвостовой \n: иначе пустая последняя строка у <pre> схлопывается,
                и каретка на ней уезжает ниже подсветки. */}
            <pre className={styles.highlight} aria-hidden="true">
              {highlightPython(code)}
              {'\n'}
            </pre>
            <textarea
              ref={ref}
              className={styles.input}
              value={code}
              readOnly={locked}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              aria-label="Код решения"
              placeholder="# Напишите программу здесь"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              cols={1}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
