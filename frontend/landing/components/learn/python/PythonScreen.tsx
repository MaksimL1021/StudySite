'use client';

import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import {
  PYTHON_COURSE,
  blockDoneCount,
  isBlockComplete,
  type PyBlock,
  type PySubblock,
} from '@/lib/python-course';
import { copyText } from '@/lib/clipboard';
import { PYTHON_CONTENT } from '@/lib/python-content';
import { loadQuizResults, saveQuizResults } from '@/lib/python-quiz-state';
import { PYTHON_QUIZ } from '@/lib/python-quiz';
import { usePythonProgress } from '@/lib/use-python-progress';

import { PaneIcon } from '../PaneIcon';

import { MethodTabs, type PyMethod } from './MethodTabs';
import { PyQuiz, type PyQuizResult } from './PyQuiz';
import { highlightPython } from './pyHighlight';

import styles from './PythonScreen.module.css';

/** Ссылка на тему в плоском порядке курса (для активной темы и переходов). */
type SubRef = { block: PyBlock; sub: PySubblock };

/** Якорь в конце параграфа: сюда ведёт ссылка «упражнения» из «Содержания». */
const TASKS_ANCHOR = 'py-tasks';

/**
 * Страница «Python» внутри курса. Раскладка как в хендбуке Яндекс Образования:
 * слева большое sticky-«Содержание» (двухуровневая навигация блок → подблок),
 * справа область чтения выбранной темы. Ровно два уровня.
 *
 * Прогресс ученик ведёт сам: круглая отметка справа от подблока — тумблер
 * «пройдено» (плюс кнопка «Параграф прочитан» под текстом справа). Счётчик блока
 * «Пройдено X/Y» и его «пройден целиком» считаются автоматически. Хранилище —
 * сервис progress через usePythonProgress/useCourseProgress (namespace `python`),
 * не localStorage. Текст параграфов — из `lib/python-content.ts` (переливка
 * авторской рукописи «Питон 2.pdf», markdown, рендерится через PyMarkdown ниже);
 * хвоста главы 9 в рукописи нет, поэтому для части id из
 * python-course.ts контента нет — на этот случай есть запасной текст.
 */
export function PythonScreen({ courseId }: { courseId: string }) {
  const { ready, done, toggle } = usePythonProgress(courseId);

  // Активная (открытая справа) тема. Пришли по ссылке на тему (`?p=3.5`, так ведут
  // Python-шаги «Плана») — открываем её; иначе ту, на которой ученик остановился
  // (localStorage, ленивым инициализатором: без мигания 1.1).
  const [active, setActive] = useState<string>(
    () => readLinkedActive() ?? readSavedActive(courseId) ?? PYTHON_COURSE[0].subblocks[0].id,
  );
  // Раскрытые блоки: первый (как в референсе) и тот, где лежит активная тема.
  const [open, setOpen] = useState<Set<string>>(
    () => new Set([PYTHON_COURSE[0].id, blockOf(active)]),
  );
  // Развёрнут ли сайдбар «Содержание» (можно свернуть, как у Яндекса).
  const [navOpen, setNavOpen] = useState(true);

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Открыть тему справа (и гарантированно раскрыть её блок в сайдбаре).
  const openSub = (blockId: string, subId: string) => {
    setActive(subId);
    setOpen((prev) => (prev.has(blockId) ? prev : new Set(prev).add(blockId)));
  };

  // Запрос «прокрутить к задачам»: счётчик, а не флаг, чтобы повторный клик по
  // ссылке той же темы тоже срабатывал. Прокрутка в эффекте: он идёт после
  // отрисовки, когда в читалке уже новый параграф и его якорь.
  const [tasksScroll, setTasksScroll] = useState(0);
  const openTasks = (blockId: string, subId: string) => {
    openSub(blockId, subId);
    setTasksScroll((n) => n + 1);
  };
  useEffect(() => {
    if (tasksScroll === 0) return;
    document.getElementById(TASKS_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [tasksScroll]);

  useEffect(() => {
    try {
      window.localStorage.setItem(activeStorageKey(courseId), active);
    } catch {
      /* хранилище недоступно: после перезагрузки откроется 1.1 */
    }
  }, [courseId, active]);

  // Итоги задач блока «Упражнения» по id задачи. Живут здесь, а не в PyQuiz: по ним
  // же считается «упражнения n/k» в «Содержании». Переживают перезагрузку
  // (localStorage, ленивый инициализатор: иначе первый кадр показывал бы все
  // задачи нерешёнными). Черновики ответов сохраняет сам PyQuiz.
  const [quizResults, setQuizResults] = useState<Record<string, PyQuizResult>>(() =>
    loadQuizResults(courseId),
  );
  useEffect(() => {
    saveQuizResults(courseId, quizResults);
  }, [courseId, quizResults]);

  // `null` — задачу сбросили кнопкой «ещё раз»: убираем итог совсем, чтобы она
  // снова выглядела нетронутой. Прежде итог «верно» был несменяемым, но тогда и
  // сброс не возвращал задачу в исходное состояние.
  const saveQuizResult = (id: string, result: PyQuizResult | null) =>
    setQuizResults((prev) => {
      if (result === null) {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return prev[id] === result ? prev : { ...prev, [id]: result };
    });

  // Плоский порядок тем — для активной темы и переходов «предыдущая/следующая».
  const flat = useMemo<SubRef[]>(
    () => PYTHON_COURSE.flatMap((block) => block.subblocks.map((sub) => ({ block, sub }))),
    [],
  );
  const activeIdx = flat.findIndex((x) => x.sub.id === active);
  const activeInfo = activeIdx >= 0 ? flat[activeIdx] : null;
  const prev = activeIdx > 0 ? flat[activeIdx - 1] : null;
  const next = activeIdx >= 0 && activeIdx < flat.length - 1 ? flat[activeIdx + 1] : null;

  const activeDone = activeInfo ? done.has(activeInfo.sub.id) : false;
  // Текст параграфа. Может отсутствовать: хвост главы 9 не перелит
  // из рукописи, потому что его там нет (см. комментарий в python-course.ts).
  const article = activeInfo ? PYTHON_CONTENT[activeInfo.sub.id] : undefined;
  const go = (t: SubRef) => openSub(t.block.id, t.sub.id);

  return (
    <div
      className={`${styles.layout}${navOpen ? '' : ` ${styles.layoutCollapsed}`}`}
      aria-busy={!ready}
    >
      {/* ───────── Сайдбар «Содержание» ───────── */}
      {/* Панель всегда в DOM: свёрнутая она уезжает за левый край с анимацией
          (размонтирование давало резкое появление и исчезновение). Скрытие от
          скринридеров и вывод из таб-порядка делает visibility в CSS. */}
      <aside className={styles.sidebar} aria-label="Содержание курса Python">
        <div className={styles.sideHead}>
          <h2 className={styles.sideTitle}>Содержание</h2>
        </div>

        <nav className={styles.nav}>
          {PYTHON_COURSE.map((block) => (
            <BlockGroup
              key={block.id}
              block={block}
              done={done}
              expanded={open.has(block.id)}
              activeId={active}
              onToggleOpen={() => toggleOpen(block.id)}
              onOpenSub={(subId) => openSub(block.id, subId)}
              onOpenTasks={(subId) => openTasks(block.id, subId)}
              quizResults={quizResults}
              onToggleMark={toggle}
            />
          ))}
        </nav>
      </aside>

      {/* Кнопка вне панели, сразу справа от неё: при сворачивании переезжает к
          левому краю вместе с ней. Залитая колонка в иконке = панель на месте. */}
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setNavOpen((v) => !v)}
        aria-label={navOpen ? 'Свернуть содержание' : 'Открыть содержание'}
        aria-expanded={navOpen}
      >
        <PaneIcon filled={navOpen} className={styles.paneIcon} />
      </button>

      {/* ───────── Область чтения (страница урока) ───────── */}
      <section className={styles.reader}>
        {activeInfo ? (
          <article className={styles.article}>
            <p className={styles.crumbs}>
              {activeInfo.block.num}. {activeInfo.block.title}
            </p>
            <h1 className={styles.h1}>
              <span className={styles.h1num}>{activeInfo.sub.num}</span> {activeInfo.sub.title}
            </h1>
            {article?.dek ? <p className={styles.dek}>{article.dek}</p> : null}

            <div className={styles.body}>
              {article ? (
                <>
                  {/* «Ключевые вопросы параграфа» — из рукописи (не у каждого параграфа),
                      врезка в стиле уже существующего «Важно». */}
                  {article.keyQuestions ? (
                    <div className={styles.callout}>
                      <span className={styles.calloutTag}>Ключевые вопросы параграфа</span>
                      <ol className={styles.calloutList}>
                        {article.keyQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                  {/* key: новый параграф начинает с чистого состояния (вкладки методов
                      снова на первом методе), а перерисовка того же параграфа его не трогает */}
                  <PyMarkdown key={activeInfo.sub.id}>{article.body}</PyMarkdown>
                  {article.osVariants ? <OsInstructions variants={article.osVariants} /> : null}
                </>
              ) : (
                <p className={styles.p}>
                  Материалы этой темы скоро появятся: в исходной рукописи курса их ещё нет.
                </p>
              )}
            </div>

            {/* Конец параграфа: блок «Упражнения», сюда же прокручивает ссылка «упражнения»
                из «Содержания». key: у нового параграфа степпер с первой задачи. */}
            {PYTHON_QUIZ[activeInfo.sub.id] ? (
              <section id={TASKS_ANCHOR} className={styles.tasksAnchor} aria-label="Упражнения">
                <PyQuiz
                  key={activeInfo.sub.id}
                  courseId={courseId}
                  tasks={PYTHON_QUIZ[activeInfo.sub.id]}
                  results={quizResults}
                  onResult={saveQuizResult}
                  renderMd={(md) => <PyMarkdown>{md}</PyMarkdown>}
                />
              </section>
            ) : null}

            {/* Тумблер «прочитан» в нашем зелёном. Подпись постоянная, состояние видно по
                самому тумблеру (и aria-checked для скринридера). */}
            <button
              type="button"
              className={`${styles.readSwitch}${activeDone ? ` ${styles.readSwitchOn}` : ''}`}
              onClick={() => toggle(activeInfo.sub.id)}
              role="switch"
              aria-checked={activeDone}
            >
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchKnob} />
              </span>
              <span className={styles.switchLabel}>Параграф прочитан</span>
            </button>

            {/* Переходы предыдущая/следующая тема. */}
            <nav className={styles.prevNext} aria-label="Навигация по темам">
              {prev ? (
                <NavCard dir="prev" info={prev} onGo={go} />
              ) : (
                <span className={styles.navSpacer} />
              )}
              {next ? (
                <NavCard dir="next" info={next} onGo={go} />
              ) : (
                <span className={styles.navSpacer} />
              )}
            </nav>
          </article>
        ) : null}
      </section>
    </div>
  );
}

/**
 * Моноширинная карточка одной из «сущностей» параграфа:
 *  - `code`   — КОД примера: шапка «Код» + иконка копирования справа;
 *  - `output` — ВЫВОД программы: ярлык «Вывод», тот же фрейм, что у кода, без копии;
 *  - `input`  — ВХОДНЫЕ ДАННЫЕ задачи из блока «Задачи»: фрейм вывода с ярлыком
 *    «Входные данные» (то, что пользователь вводит в input());
 *  - `plain`  — просто фрейм БЕЗ ярлыка (псевдокод / синтаксический шаблон, который
 *    не запускают, — подпись сверху не нужна); текст в нём не выделяется и не копируется:
 *    это шаблон для чтения, а не код для вставки.
 * Четвёртая смысловая сущность, ПОЯСНЕНИЕ, — это blockquote (см. ниже).
 */
function CodeBlock({
  code,
  variant = 'code',
}: {
  code: string;
  variant?: 'code' | 'output' | 'plain' | 'input';
}) {
  const [copied, setCopied] = useState(false);

  // Возврат иконки к исходной; таймер снимаем, чтобы не дёргать состояние
  // размонтированного блока (параграф можно сменить сразу после клика).
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    setCopied(await copyText(code));
  };
  // Входные данные рисуются как вывод: моноширинный текст без подсветки и копии.
  const isOutput = variant === 'output' || variant === 'input';
  const isPlain = variant === 'plain';
  return (
    <div
      className={`${styles.codeBlock}${isOutput ? ` ${styles.outputBlock}` : ''}${
        variant === 'input' ? ` ${styles.inputBlock}` : ''
      }${isPlain ? ` ${styles.plainBlock}` : ''}`}
    >
      {isPlain ? null : isOutput ? (
        <span className={styles.blockLabel}>
          {variant === 'input' ? 'Входные данные' : 'Вывод'}
        </span>
      ) : (
        // Шапка кода как на странице номера (numbers/CodeBlock.tsx): ярлык слева,
        // копирование иконкой справа. В шапке, а не поверх листинга: поверх кнопка
        // перекрывала бы первую строку кода.
        <div className={`${styles.blockLabel} ${styles.codeBar}`}>
          <span>Код</span>
          <button
            type="button"
            className={`${styles.copyBtn}${copied ? ` ${styles.copyBtnOn}` : ''}`}
            aria-label={copied ? 'Код скопирован' : 'Скопировать код'}
            onClick={copy}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {copied ? (
                <path d="M5 12.5l5 5L19 6.5" />
              ) : (
                <>
                  <rect x="9" y="9" width="11" height="11" rx="2.5" />
                  <path d="M15 9V6.5A2.5 2.5 0 0012.5 4h-6A2.5 2.5 0 004 6.5v6A2.5 2.5 0 006.5 15H9" />
                </>
              )}
            </svg>
          </button>
        </div>
      )}
      <pre className={styles.pre}>
        <code>{isOutput ? code : highlightPython(code)}</code>
      </pre>
    </div>
  );
}

/* Компоненты и плагины разметки живут на уровне модуля: объект, созданный внутри
   PyMarkdown, на каждой перерисовке давал бы новые типы компонентов, и React
   пересоздавал бы всё дерево параграфа. Так сворачивание «Содержания» сбрасывало
   выбранную вкладку в MethodTabs на первый метод. */
const MD_REMARK = [remarkGfm, remarkMath];
// Формулы курса рисует KaTeX, а не `lib/tex-lite` из «Номеров»: в параграфах это
// настоящие выводы на отдельной строке (факториал и Фибоначчи в 7.6), им нужна
// полноценная вёрстка TeX. tex-lite остаётся у условий задач, где формула стоит
// внутри текста и обязана переноситься вместе с ним.
const MD_REHYPE = [rehypeKatex];
const MD_COMPONENTS: Components = {
  p: ({ children }) => <p className={styles.p}>{children}</p>,
  // Скриншоты: `![описание](путь)`. Пока вместо пути стоит `screenshot`, рисуем
  // рамку-заглушку с описанием для автора; с настоящим путём выводим картинку.
  // span, а не div: react-markdown кладёт картинку внутрь <p>.
  img: ({ src, alt }) =>
    !src || src === 'screenshot' ? (
      <span className={styles.shotSlot} role="note">
        <span className={styles.shotTag}>Место под скриншот</span>
        <span className={styles.shotDesc}>{alt}</span>
      </span>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={styles.shot}
        src={src}
        alt={alt ?? ''}
        loading="lazy"
        // Пара скринов в одном абзаце делит ширину по пропорциям картинок, тогда
        // оба выходят одной высоты (см. .p:has(> .shot + .shot) в стилях).
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalHeight) img.style.flexGrow = String(img.naturalWidth / img.naturalHeight);
        }}
      />
    ),
  // Внешние ссылки (python.org и т.п.) открываем в новой вкладке, чтобы не терять параграф.
  a: ({ href, children }) => (
    <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  h2: ({ children }) => <h2 className={styles.h2}>{children}</h2>,
  h3: ({ children }) => <h3 className={styles.h3}>{children}</h3>,
  h4: ({ children }) => <h4 className={styles.h4}>{children}</h4>,
  ul: ({ children }) => <ul className={styles.list}>{children}</ul>,
  ol: ({ children }) => <ol className={styles.listOrdered}>{children}</ol>,
  table: ({ children }) => (
    <div className={styles.tableWrap}>
      <table className={styles.table}>{children}</table>
    </div>
  ),
  // Пояснение к примеру — blockquote (`> …` в черновике), оформлен тем же
  // ярлыком, что код и вывод, чтобы три сущности читались как одно целое.
  blockquote: ({ children }) => (
    <div className={styles.explain}>
      <span className={styles.blockLabel}>Пояснение</span>
      <div className={styles.explainBody}>{children}</div>
    </div>
  ),
  pre: ({ children }) => <>{children}</>,
  // Язык фейковый: `pyout` — вывод, `pyin` — входные данные задачи, `pyplain` —
  // фрейм без ярлыка, `pymethods` — справочник методов (JSON из блока `@методы`
  // черновика), иначе код.
  code: ({ className, children }) =>
    className && /\bpymethods\b/.test(className) ? (
      <MethodTabs
        items={JSON.parse(String(children)) as PyMethod[]}
        renderText={(md) => <PyMarkdown>{md}</PyMarkdown>}
      />
    ) : className ? (
      <CodeBlock
        code={String(children).replace(/\n$/, '')}
        variant={
          /\bpyout\b/.test(className)
            ? 'output'
            : /\bpyin\b/.test(className)
              ? 'input'
              : /\bpyplain\b/.test(className)
                ? 'plain'
                : 'code'
        }
      />
    ) : (
      <code className={styles.code}>{children}</code>
    ),
};

/**
 * Markdown тела параграфа: тот же стек, что у условий задач в «Номерах»
 * (react-markdown + remark-gfm + remark-math, см. CondMarkdown в
 * learn/numbers/TaskCondition), только формулы рисует KaTeX, с рендером под дизайн-систему
 * читалки. Формулы в черновике — LaTeX в `$…$`/`$$…$$` (глава 7.6, факториал).
 * Код-блоки в источнике — тройные бэктики
 * с фейковым языком `pytxt` (простановлены сборкой python-content.ts из
 * 4-пробельных блоков черновика): нужны только затем, чтобы у блочного <code>
 * появился className и он однозначно отличался от инлайн-кода, где className
 * нет никогда. На эвристику «есть перенос строки» не полагаемся: однострочные
 * код-блоки (`variable = 5`) её ломают. `pre` поэтому просто разворачивается —
 * всю карточку строит CodeBlock.
 */
function PyMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={MD_REMARK} rehypePlugins={MD_REHYPE} components={MD_COMPONENTS}>
      {children}
    </ReactMarkdown>
  );
}

/** Ключ «последняя открытая тема» Python-раздела, свой у каждого курса. */
function activeStorageKey(courseId: string): string {
  return `sfc:python-active:${courseId}`;
}

/** Тема из адреса (`?p=<id подблока>`, см. `pythonHref`), если она есть в программе.
 *  Экран клиентский (его монтирует LearnGate), поэтому адрес читаем прямо из window. */
function readLinkedActive(): string | null {
  try {
    const linked = new URLSearchParams(window.location.search).get('p');
    return linked && blockOf(linked) ? linked : null;
  } catch {
    return null;
  }
}

/** Сохранённая тема, если она ещё есть в программе (курс могли переписать). */
function readSavedActive(courseId: string): string | null {
  try {
    const saved = window.localStorage.getItem(activeStorageKey(courseId));
    return saved && blockOf(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** id блока, в котором лежит тема; пустая строка, если такой темы нет. */
function blockOf(subId: string): string {
  return PYTHON_COURSE.find((b) => b.subblocks.some((s) => s.id === subId))?.id ?? '';
}

type OsId = 'windows' | 'mac';

const OS_OPTIONS: { id: OsId; label: string }[] = [
  { id: 'windows', label: 'Windows' },
  { id: 'mac', label: 'macOS' },
];

/** Выбор ОС запоминаем в браузере: вернувшись к параграфу, ученик сразу видит свою
 * инструкцию. Это удобство одного устройства, не прогресс, поэтому localStorage. */
const OS_STORAGE_KEY = 'sfc:python-os';

/**
 * Инструкция «под свою ОС» (параграф 1.3): две кнопки с логотипами, под ними
 * markdown выбранного варианта. По умолчанию открыта Windows (её у учеников
 * большинство), сохранённый выбор её перекрывает.
 */
function OsInstructions({ variants }: { variants: Record<OsId, string> }) {
  // Ленивый инициализатор, а не эффект: иначе первый кадр всегда Windows и у
  // выбравших macOS инструкция мигает (экраны /learn клиентские, SSR-расхождения нет).
  const [os, setOs] = useState<OsId>(() => {
    try {
      const saved = window.localStorage.getItem(OS_STORAGE_KEY);
      if (saved === 'windows' || saved === 'mac') return saved;
    } catch {
      /* хранилище недоступно: остаётся Windows */
    }
    return 'windows';
  });

  const choose = (id: OsId) => {
    setOs(id);
    try {
      window.localStorage.setItem(OS_STORAGE_KEY, id);
    } catch {
      /* не запомнили, не страшно */
    }
  };

  return (
    <>
      <div className={styles.osPicker} role="radiogroup" aria-label="Операционная система">
        {OS_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={os === o.id}
            className={`${styles.osBtn}${os === o.id ? ` ${styles.osBtnOn}` : ''}`}
            onClick={() => choose(o.id)}
          >
            <OsLogo os={o.id} />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      <PyMarkdown>{variants[os]}</PyMarkdown>
    </>
  );
}

function OsLogo({ os }: { os: OsId }) {
  if (os === 'windows') {
    return (
      <svg className={styles.osLogo} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 5.1 10.4 4v7.2H3zM11.4 3.9 21 2.5v8.7h-9.6zM3 12.2h7.4v7.2L3 18.3zM11.4 12.2H21v8.8l-9.6-1.4z" />
      </svg>
    );
  }
  return (
    <svg className={styles.osLogo} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

/** Карточка перехода на предыдущую/следующую тему. */
function NavCard({
  dir,
  info,
  onGo,
}: {
  dir: 'prev' | 'next';
  info: SubRef;
  onGo: (t: SubRef) => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.navCard}${dir === 'next' ? ` ${styles.navNext}` : ''}`}
      onClick={() => onGo(info)}
    >
      <span className={styles.navDir}>{dir === 'prev' ? 'Предыдущая тема' : 'Следующая тема'}</span>
      <span className={styles.navTitle}>
        {info.sub.num} {info.sub.title}
      </span>
    </button>
  );
}

/** Группа сайдбара: шапка блока (номер, название, шеврон, «Пройдено X/Y») +
 * раскрывающийся список подблоков с круглой отметкой справа. */
function BlockGroup({
  block,
  done,
  expanded,
  activeId,
  onToggleOpen,
  onOpenSub,
  onOpenTasks,
  quizResults,
  onToggleMark,
}: {
  block: PyBlock;
  done: Set<string>;
  expanded: boolean;
  activeId: string;
  onToggleOpen: () => void;
  onOpenSub: (subId: string) => void;
  onOpenTasks: (subId: string) => void;
  quizResults: Readonly<Record<string, PyQuizResult>>;
  onToggleMark: (subId: string) => void;
}) {
  const count = blockDoneCount(block, done);
  const total = block.subblocks.length;
  const complete = isBlockComplete(block, done);
  const panelId = `py-nav-${block.id}`;

  return (
    <div className={styles.group}>
      <button
        type="button"
        className={styles.groupHead}
        onClick={onToggleOpen}
        aria-expanded={expanded}
        aria-controls={panelId}
      >
        <span className={styles.groupTop}>
          <span className={styles.groupNum}>{block.num}.</span>
          <span className={styles.groupTitle}>{block.title}</span>
          <span
            className={`${styles.chevron}${expanded ? ` ${styles.chevronUp}` : ''}`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M6 9 L12 15 L18 9"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
        <span className={`${styles.groupProg}${complete ? ` ${styles.groupProgDone}` : ''}`}>
          Пройдено {count}/{total}
        </span>
      </button>

      <ul id={panelId} className={styles.subs} hidden={!expanded}>
        {block.subblocks.map((sub) => {
          const checked = done.has(sub.id);
          const isActive = sub.id === activeId;
          const tasks = PYTHON_QUIZ[sub.id];
          const taskCount = tasks?.length ?? 0;
          const solved = tasks?.filter((t) => quizResults[t.id] === 'right').length ?? 0;
          return (
            <li key={sub.id} className={styles.subRow}>
              <div className={styles.subMain}>
                <button
                  type="button"
                  className={`${styles.subLink}${isActive ? ` ${styles.subLinkActive}` : ''}${
                    taskCount ? ` ${styles.subLinkWithTasks}` : ''
                  }`}
                  onClick={() => onOpenSub(sub.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className={styles.subNum}>{sub.num}</span>
                  <span className={styles.subTitle}>{sub.title}</span>
                </button>

                {/* «упражнения n/k» веткой от подглавы: открывает тему и прокручивает
                    в конец параграфа, к задачам. */}
                {taskCount ? (
                  <button
                    type="button"
                    className={styles.taskLink}
                    onClick={() => onOpenTasks(sub.id)}
                    aria-label={`${sub.num} ${sub.title}: упражнения, решено ${solved} из ${taskCount}`}
                  >
                    <TaskBranch />
                    <span className={styles.taskLabel}>Упражнения</span>
                    <span
                      className={`${styles.taskCount}${
                        solved === taskCount ? ` ${styles.taskCountDone}` : ''
                      }`}
                    >
                      {solved}/{taskCount}
                    </span>
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                className={`${styles.mark}${checked ? ` ${styles.markOn}` : ''}`}
                onClick={() => onToggleMark(sub.id)}
                aria-pressed={checked}
                aria-label={
                  checked
                    ? `${sub.num} ${sub.title}: снять отметку «пройдено»`
                    : `${sub.num} ${sub.title}: отметить «пройдено»`
                }
              >
                {/* Галочка «рисуется» по контуру — как на «Вариантах» и в «Номерах». */}
                <svg className={styles.markIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    className={styles.markPath}
                    pathLength={1}
                    d="M6 12.5 L10 16.5 L18 7.5"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Ветка-уголок перед «упражнения»: вертикаль тянется вверх к названию подглавы, но
 * начинается с y = 7, иначе её верх налезал на номер подглавы.
 * Кнопка выровнена по базовой линии, а нижний край SVG встаёт на неё, поэтому
 * горизонталь (y = 20.3) поднята от низа на половину высоты строчной буквы
 * Inter (0.55em × 13.5px / 2 ≈ 3.7px) и идёт ровно по середине «з».
 */
function TaskBranch() {
  return (
    <svg className={styles.taskBranch} viewBox="0 0 16 24" fill="none" aria-hidden="true">
      <path
        d="M2 7v9.8a3.5 3.5 0 0 0 3.5 3.5H15"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </svg>
  );
}
