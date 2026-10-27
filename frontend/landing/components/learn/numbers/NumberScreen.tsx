'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { ApiError } from '@/lib/api';
import { type Face, type Timecode } from '@/lib/content-api';
import { getCard } from '@/lib/numbers-data';
import { workHeading } from '@/lib/work-path';
import { useNumberContent, type NumberBlock } from '@/lib/number-content';
import { updateSkeletonTitles } from '@/lib/course-skeleton';
import {
  deleteWorkVideo,
  getNumberTemplate,
  getNumberVideos,
  saveBlockTitle,
  saveWorkVideo,
  type BlockTitle,
  type NumberTemplate,
  type WorkVideo,
} from '@/lib/content-api';
import { getAccessToken, requireAccessToken } from '@/lib/auth-api';
import { useEditMode } from '@/lib/edit-mode';
import { useWorksDone } from '@/lib/works-done';
import { useFavorites } from '@/lib/favorites';
import { normalizeTimecodes } from '@/lib/razbor';
import { useTaskResults, type TaskResult } from '@/lib/task-check';

import { StarIcon, TaskCondition, TaskActions } from './TaskCondition';
import { VideoPlayer, useRazborPosition } from './VideoPlayer';
import { WorkMedia } from './WorkMedia';
import { WorkTitle } from './WorkTitle';
import { VideoAdmin } from '../VideoAdmin';
import { TaskAdminPanel } from './TaskAdminPanel';
import { flyToFavorites } from './flyToFavorites';
import styles from './NumberScreen.module.css';

/**
 * Страница номера. Источник истины — сервис `content` (выгрузка Google Drive): грани
 * КР/ДЗ/NEW/Повторение, в каждой блоки = реальные папки-грани, у блока задачи это
 * реальные картинки заданий с ответом по кнопке «Показать ответ» (в ДЗ вместо неё
 * ввод ответа с проверкой, см. `TaskActions`). Сколько блоков и
 * повторений в выгрузке, столько и показываем. Название работы редактор задаёт из
 * этой же таблицы (`content_blocks`); работа без названия подписывается родом работы
 * («Классная работа», «Повторение 2»). Отметка «пройдено» на блоке — реальная запись
 * прогресса (namespace `works`, id `<номер>:<слаг-грани>`).
 *
 * Прежний мок (numbers-data/plan-data) к действительности отношения не имеет и здесь
 * больше не используется (кроме `getCard` — это кодификатор ЕГЭ: номер и его тема).
 * Видео/таймкоды/избранное появятся позже; сейчас «заполняем то что есть».
 */

/* ── Иконки колонок (Tabler outline, инлайн — без внешних зависимостей) ──────── */
const svgBase = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function IconPencil() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M4 20h4l10.5 -10.5a2.83 2.83 0 1 0 -4 -4l-10.5 10.5v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}
function IconHome() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M5 12l-2 0l9 -9l9 9l-2 0" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" />
      <path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />
    </svg>
  );
}
function IconSparkles() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M16 6a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z" />
      <path d="M9 9a3 3 0 0 1 3 3a3 3 0 0 1 3 -3a3 3 0 0 1 -3 -3a3 3 0 0 1 -3 3z" />
    </svg>
  );
}
function IconRefresh() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
    </svg>
  );
}
const FACE_META: Record<Face, { icon: ReactNode; heading: string }> = {
  kr: { icon: <IconPencil />, heading: 'Классная работа' },
  dz: { icon: <IconHome />, heading: 'Домашнее задание' },
  new: { icon: <IconSparkles />, heading: 'NEW' },
  repeat: { icon: <IconRefresh />, heading: 'Повторение' },
};

/** Порядок колонок-граней в обзоре. */
const COLUMN_ORDER: Face[] = ['kr', 'dz', 'repeat', 'new'];

/** Пустые таймкоды одной ссылкой: у работы без разбора хук позиции всё равно
 *  вызывается, и новый массив на каждый рендер пересоздавал бы колбэк. */
const EMPTY_TIMECODES: Timecode[] = [];

/** id отметки «пройдено» блока (namespace `works`): номер + слаг-грань уникальны. */
function workId(cardId: string, blockId: string): string {
  return `${cardId}:${blockId}`;
}

function CheckMark({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        pathLength={1}
        d="M6 12.5 L10 16.5 L18 7.5"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NumberScreen({
  courseId,
  cardId,
  initialFace,
  initialBlock,
  initialTask,
}: {
  courseId: string;
  cardId: string;
  initialFace?: Face;
  initialBlock?: string;
  initialTask?: number;
}) {
  const card = getCard(cardId);
  const { faces, ready, error, reload } = useNumberContent(courseId, cardId);
  const works = useWorksDone(courseId);
  const { editor } = useEditMode();
  const [open, setOpen] = useState<{ face: Face; blockId: string } | null>(
    initialFace && initialBlock ? { face: initialFace, blockId: initialBlock } : null,
  );
  // Разборы работ номера: одно видео на блок грани. Грузим вместе с номером, чтобы
  // страница работы открывалась уже с плеером, а не дорисовывала его.
  const [videos, setVideos] = useState<WorkVideo[]>([]);
  // Возвращает обещание: плеер ждёт его, когда подписанная ссылка протухла, чтобы
  // продолжить уже со свежей.
  const reloadVideos = useCallback(async (): Promise<void> => {
    const token = getAccessToken();
    if (!token) return;
    await getNumberVideos(courseId, cardId, token)
      // Метки чистим один раз на входе: и плеер, и панель таймкодов берут их
      // отсюда, поэтому индекс подсвеченной главы у них общий.
      .then((list) =>
        setVideos(list.map((v) => ({ ...v, timecodes: normalizeTimecodes(v.timecodes) }))),
      )
      .catch(() => {
        /* без разборов страница работает, просто с пустым плеером */
      });
  }, [courseId, cardId]);
  useEffect(() => {
    void reloadVideos();
  }, [reloadVideos]);

  // Шаблон номера (бывают ли в нём приложенные файлы) тянем один раз на весь
  // экран: по нему решается, показывать ли кнопки файлов у задачи.
  const [template, setTemplate] = useState<NumberTemplate | null>(null);
  useEffect(() => {
    const token = getAccessToken();
    if (!editor || !token) return;
    let active = true;
    getNumberTemplate(cardId, token)
      .then((t) => {
        if (active) setTemplate(t);
      })
      .catch(() => {
        /* без шаблона просто не показываем редакторские поля */
      });
    return () => {
      active = false;
    };
  }, [editor, cardId]);

  if (!card) return null; // страница гейтит через notFound()

  // Контент не пришёл (сеть, упавший сервис, протухшая сессия, которую не удалось
  // переподписать). Говорим об этом словами и даём повторить: иначе колонки
  // остаются в «Загрузка…» навсегда и страница выглядит вечно грузящейся. Пустой
  // номер (задач ещё нет вовсе) сюда НЕ попадает: его отдаёт хук как пустой список
  // граней, и ниже рисуется таблица-заглушка.
  if (error) {
    return (
      <div className={`container ${styles.loadError}`}>
        <p className={styles.loadErrorText}>Не удалось загрузить номер. Проверь соединение.</p>
        <button type="button" className="btn btn-outline btn-sm" onClick={reload}>
          Повторить
        </button>
      </div>
    );
  }

  const blocksByFace = new Map<Face, NumberBlock[]>();
  for (const group of faces ?? []) blocksByFace.set(group.face, group.blocks);
  // Номер, в котором нет ни одной задачи (напр. №23, пока его не наполнили). Таблицу
  // всё равно рисуем: пустые колонки под пунктиром честнее, чем экран ошибки.
  const numberEmpty = ready && blocksByFace.size === 0;

  // Разбор блока.
  if (open) {
    const block = (blocksByFace.get(open.face) ?? []).find((b) => b.id === open.blockId);
    if (block) {
      return (
        <BlockDetail
          courseId={courseId}
          face={open.face}
          block={block}
          initialTask={initialTask}
          onBack={() => setOpen(null)}
          onContentChanged={reload}
          template={template}
          cardId={cardId}
          video={videos.find((v) => v.gran_slug === block.id) ?? null}
          onVideoChanged={reloadVideos}
        />
      );
    }
    // Блок не найден, потому что контент номера ещё не пришёл (он грузится асинхронно).
    // Проваливаться в таблицу граней тут нельзя: по диплинку просили конкретную работу,
    // и мелькание сетки перед ней читается как «кинуло не туда, а потом перебросило».
    // Ждём молча и уходим в таблицу только если контент УЖЕ пришёл, а блока в нём нет
    // (битая ссылка: работу переименовали или удалили).
    if (!ready) {
      return (
        <div className={`container ${styles.detail}`} aria-busy="true">
          <p className={styles.empty}>Загрузка…</p>
        </div>
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.numHead}>
          <span className={styles.huge}>{card.label.replace('№', '')}</span>
          <div className={styles.numMeta}>
            <span className={styles.numEye}>Номер</span>
            {card.topic && <span className={styles.numTopic}>{card.topic}</span>}
          </div>
        </header>
        <div className={styles.board} aria-busy={!ready}>
          <div className={styles.head}>
            {COLUMN_ORDER.map((f) => (
              <div key={f} className={styles.colHead}>
                <span className={styles.colIcon}>{FACE_META[f].icon}</span>
                <span className={styles.colTitle}>{FACE_META[f].heading}</span>
              </div>
            ))}
          </div>
          <div className={styles.grid}>
            {COLUMN_ORDER.map((f) => {
              const blocks = blocksByFace.get(f) ?? [];
              return (
                <div key={f} className={styles.col}>
                  <div className={styles.cards}>
                    {!ready ? (
                      <p className={styles.empty}>Загрузка…</p>
                    ) : blocks.length === 0 ? (
                      <EmptyPlate face={f} numberEmpty={numberEmpty} />
                    ) : (
                      blocks.map((b) => (
                        <WorkCard
                          key={b.id}
                          cardId={cardId}
                          block={b}
                          editor={editor}
                          checked={works.has(workId(cardId, b.id))}
                          onToggle={() => works.toggle(workId(cardId, b.id))}
                          onOpen={() => setOpen({ face: f, blockId: b.id })}
                          onRenamed={(titles) => {
                            updateSkeletonTitles(courseId, cardId, titles);
                            reload();
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Пустая грань: плашка-пунктир в габарите карточки работы, а не строчка «пока нет
 * работ». Пунктир читается как «место под работу, её тут ещё нет», и колонка не
 * схлопывается — таблица держит форму. Та же плашка стоит во всех четырёх колонках
 * у номера, в котором задач нет вовсе.
 */
function EmptyPlate({ face, numberEmpty }: { face: Face; numberEmpty: boolean }) {
  // У пустого номера все грани пусты одинаково, и фраза про «новые типы» там не о чем:
  // новых типов не бывает у номера, в котором нет и старых.
  const text =
    face === 'new' && !numberEmpty
      ? 'За этот год новых типов задач в этом номере не появилось.'
      : 'Заданий пока нет.';
  return (
    <div className={styles.newEmpty}>
      <p className={styles.newEmptyText}>{text}</p>
    </div>
  );
}

/**
 * Карточка работы в таблице номера: название работы, под ним метка грани (КР1, ДЗ2),
 * справа отметка «пройдено». Название приходит из админки; работе без своего названия
 * подпись считает `toFaces` по её грани.
 *
 * Редактору карточка даёт переименовать работу на месте. Переименовывается ТОЛЬКО
 * подпись: слаг работы (`block.id`) остаётся прежним, по нему стоят отметки
 * «пройдено» и ссылки из «Избранного».
 */
function WorkCard({
  cardId,
  block,
  editor,
  checked,
  onToggle,
  onOpen,
  onRenamed,
}: {
  cardId: string;
  block: NumberBlock;
  editor: boolean;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Название сохранено (все названия номера) — обновляем номер и «План»,
   *  чтобы подписи сошлись везде. */
  onRenamed: (titles: BlockTitle[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(block.named ? block.title : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const titles = await saveBlockTitle(
        { number: cardId, gran_slug: block.id, title: draft.trim() },
        requireAccessToken(),
      );
      setEditing(false);
      onRenamed(titles);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить название.');
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <form className={`${styles.card} ${styles.cardEdit}`} onSubmit={save}>
        <span className={styles.bar} aria-hidden="true" />
        <div className={styles.cardEditBody}>
          <label className="sr-only" htmlFor={`block-title-${block.id}`}>
            Название работы «{block.defaultTitle}»
          </label>
          <input
            id={`block-title-${block.id}`}
            className={styles.titleInput}
            type="text"
            value={draft}
            maxLength={120}
            autoFocus
            placeholder={block.title}
            onChange={(e) => setDraft(e.target.value)}
          />
          {error && <p className={styles.titleError}>{error}</p>}
          <div className={styles.titleActions}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? 'Сохраняем…' : 'Сохранить'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={busy}
              onClick={() => {
                setDraft(block.named ? block.title : '');
                setError(null);
                setEditing(false);
              }}
            >
              Отмена
            </button>
          </div>
          {/* Пустое поле — не пустая подпись, а возврат к подписи по умолчанию. */}
          <p className={styles.titleHint}>Пустое название вернёт подпись «{block.defaultTitle}»</p>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`${styles.card}${checked ? ` ${styles.cardDone}` : ''}${
        editor ? ` ${styles.cardEditable}` : ''
      }`}
    >
      <span className={styles.bar} aria-hidden="true" />
      <button type="button" className={styles.cardBody} onClick={onOpen}>
        <span className={styles.cardTitle}>{block.title}</span>
      </button>
      {editor && (
        <button
          type="button"
          className={styles.renameBtn}
          aria-label={`Переименовать работу «${block.title}»`}
          onClick={() => setEditing(true)}
        >
          <IconPencil />
        </button>
      )}
      <button
        type="button"
        className={`${styles.check} ${checked ? styles.checkOn : ''}`}
        aria-pressed={checked}
        aria-label={
          checked
            ? `${block.title}: снять отметку «пройдено»`
            : `${block.title}: отметить «пройдено»`
        }
        onClick={onToggle}
      >
        <CheckMark className={styles.checkTick} />
      </button>
    </div>
  );
}

/**
 * Разбор блока: карусель-степпер по задачам, карточка активной задачи (картинка
 * задания = условие, «Показать ответ» раскрывает реальный ответ). Отметку «пройдено»
 * ставят на весь блок из списка работ, на самой карточке задачи её нет.
 */
function BlockDetail({
  courseId,
  face,
  block,
  initialTask,
  onBack,
  onContentChanged,
  template,
  cardId,
  video,
  onVideoChanged,
}: {
  courseId: string;
  /** Грань работы: нужна пути задачи («… / Классная работа / …»). */
  face: Face;
  block: NumberBlock;
  initialTask?: number;
  onBack: () => void;
  /** Редактор поправил задачу — перезапрашиваем номер: ссылки на файлы подписанные. */
  onContentChanged: () => void;
  /** Шаблон номера: null, если запрашивать его некому (не редактор). */
  template: NumberTemplate | null;
  cardId: string;
  /** Разбор этой работы; null — разбора пока нет. */
  video: WorkVideo | null;
  /** Перезапросить разборы номера: после правки редактором и когда ссылка на
   *  файл протухла (плеер ждёт обещание и продолжает со свежей). */
  onVideoChanged: () => Promise<void>;
}) {
  const count = block.tasks.length;
  const [i, setI] = useState(initialTask ? Math.min(initialTask, count) - 1 : 0);
  const [open, setOpen] = useState(false);
  const index = Math.min(Math.max(i, 0), Math.max(count - 1, 0));
  const task = block.tasks[index];
  // Переключатель задач держим на месте экрана: задачи разной высоты, и без этого
  // смена на короткую (или схлопнутое решение) поднимала низ страницы, браузер
  // подтягивал прокрутку, и стрелка уезжала из-под курсора. Перед сменой запоминаем,
  // где стоял переключатель, после отрисовки возвращаем его туда же.
  const stepperRef = useRef<HTMLDivElement>(null);
  const stepperTop = useRef<number | null>(null);
  const select = (n: number) => {
    stepperTop.current = stepperRef.current?.getBoundingClientRect().top ?? null;
    setI(n);
    setOpen(false);
  };
  useLayoutEffect(() => {
    const before = stepperTop.current;
    stepperTop.current = null;
    const el = stepperRef.current;
    if (before === null || !el) return;
    const shift = el.getBoundingClientRect().top - before;
    // instant: у html стоит плавная прокрутка, а поправка должна быть незаметной.
    if (shift !== 0) window.scrollBy({ top: shift, behavior: 'instant' });
  }, [index]);

  // Позиция разбора: клик по таймкоду перематывает видео, карточку задачи под ним
  // не трогает (так же устроена страница варианта). Подсветку строки двигает и само
  // воспроизведение, поэтому перемотка идёт отдельным запросом, а не из `at`.
  const { at, setAt, seek, seekTo } = useRazborPosition(video?.timecodes ?? EMPTY_TIMECODES);
  const works = useWorksDone(courseId);
  const workKey = workId(cardId, block.id);
  const heading = workHeading(cardId, face, block);
  // Крупная зелёная цифра, как на странице номера, только меньше. Справа путь в
  // два уровня: жирно тема номера, под ней вид работы и, если есть, её название.
  // Цифру скринридер слышит в начале заголовка.
  const title = (
    <WorkTitle
      accent={heading.num}
      spoken={`№${heading.num}. `}
      name={heading.topic}
      sub={heading.trail.join(' / ')}
    />
  );
  // Итоги задач ДЗ на засечках степпера; в остальных гранях ответ не проверяется.
  const results = useTaskResults();
  const marks = face === 'dz' ? block.tasks.map((t) => results.result(t.id)) : undefined;
  const favorites = useFavorites(courseId);
  const favored = !!task && favorites.has(task.id);
  const toggleFavorite = (e: MouseEvent<HTMLButtonElement>) => {
    if (!task) return;
    const willFavor = !favorites.has(task.id);
    favorites.toggle(task.id);
    if (willFavor) flyToFavorites(e.currentTarget);
  };

  return (
    <div className={`container ${styles.detail}`}>
      <button type="button" className={styles.back} onClick={onBack}>
        ← К номеру
      </button>

      {/* Разбор работы: плеер слева, таймкоды справа, под ними название работы и
          отметка «пройдено». Тот же блок, что на странице варианта и информационного
          блока маршрута. Название как заголовок ролика на YouTube: путь тот же, что
          над задачей, только без «Задача N» (правило одно, `lib/work-path`). */}
      {video ? (
        <WorkMedia
          cover={
            <VideoPlayer
              src={video.video_url}
              label={`Видео-разбор работы «${block.title}»`}
              chapters={video.timecodes}
              seek={seek}
              onChapterChange={setAt}
              onSourceExpired={onVideoChanged}
            />
          }
          coverFits
          videoLabel={`Видео-разбор работы, позиция ${video.timecodes[at]?.time ?? '00:00'}`}
          timecodes={video.timecodes.map((t) => ({ tc: t.time, label: t.label }))}
          at={at}
          onSeek={seekTo}
          title={title}
          doneLabel="Работа пройдена"
          isDone={works.has(workKey)}
          onToggleDone={() => works.toggle(workKey)}
        />
      ) : (
        <WorkMedia
          blank={{ videoNote: 'Видео-разбора этой работы пока нет' }}
          title={title}
          doneLabel="Работа пройдена"
          isDone={works.has(workKey)}
          onToggleDone={() => works.toggle(workKey)}
        />
      )}

      <VideoAdmin
        resetKey={`${cardId}:${block.id}`}
        hasVideo={video !== null}
        timecodes={video?.timecodes ?? []}
        // Таймкоды работы обычно размечают по задачам, так что знать, сколько их,
        // полезно прямо при наборе.
        hint={`в работе задач: ${count}`}
        onSave={async (draft, onProgress) => {
          await saveWorkVideo(
            { number: cardId, gran_slug: block.id, ...draft },
            requireAccessToken(),
            onProgress,
          );
          void onVideoChanged();
        }}
        onDelete={async () => {
          await deleteWorkVideo(cardId, block.id, requireAccessToken());
          void onVideoChanged();
        }}
      />

      <article className={`${styles.qCard}${open ? ` ${styles.qCardOpen}` : ''}`}>
        {/* Шапка карточки: переключатель задач и звезда «Избранного». Номер задачи
            пишет бегунок степпера, номер и работа уже в шапке страницы, полный путь
            только в «Избранном» (там задачи из разных работ). */}
        <div className={styles.qTop}>
          {count > 0 && (
            <>
              <div className={styles.qStepper} ref={stepperRef}>
                <Stepper count={count} index={index} onSelect={select} marks={marks} />
              </div>
              <span className={styles.qDivider} aria-hidden="true" />
            </>
          )}
          <button
            type="button"
            className={`${styles.favStar}${favored ? ` ${styles.favStarOn}` : ''}`}
            aria-pressed={favored}
            aria-label={favored ? 'Убрать из избранного' : 'Добавить в избранное'}
            disabled={!task}
            onClick={toggleFavorite}
          >
            <StarIcon />
          </button>
        </div>
        <div className={styles.qRule} />
        <div className={styles.qCond}>
          <TaskCondition task={task} index={index} />
        </div>
        <div className={styles.qRule} />
        <TaskActions task={task} index={index} open={open} onToggle={() => setOpen((o) => !o)} />
      </article>
      <TaskAdminPanel task={task} template={template} onSaved={onContentChanged} />
    </div>
  );
}

/**
 * Карусель-степпер: шкала из `count` засечек, активная — «бегунок» с номером, который
 * едет к выбранной задаче с приседанием. Позиция бегунка меряется в пикселях (ref) и
 * обновляется при навигации и ресайзе.
 */
function Stepper({
  count,
  index,
  onSelect,
  marks,
}: {
  count: number;
  index: number;
  onSelect: (i: number) => void;
  /** Итог каждой задачи (ДЗ): засечка зелёная или розовая, без итога серая. */
  marks?: (TaskResult | null)[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const prevIndex = useRef(index);
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div className={styles.stepTrack} ref={trackRef}>
          {Array.from({ length: count }, (_, k) => (
            <button
              key={k}
              type="button"
              className={`${styles.stepTick}${marks?.[k] === 'right' ? ` ${styles.tickRight}` : ''}${
                marks?.[k] === 'wrong' ? ` ${styles.tickWrong}` : ''
              }`}
              data-i={k}
              onClick={() => onSelect(k)}
              aria-label={`Задача ${k + 1}${
                marks?.[k] === 'right' ? ', решена' : marks?.[k] === 'wrong' ? ', неверно' : ''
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
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
