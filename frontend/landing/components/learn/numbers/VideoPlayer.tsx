'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { formatTime, toSeconds, type Timecode } from '@/lib/razbor';

import styles from './VideoPlayer.module.css';

/**
 * Плеер разбора. Файл лежит в нашем хранилище, сюда приходит подписанная ссылка,
 * поэтому внутри обычный `<video>`, а не чужой встроенный кадр. Нативную панель
 * браузера не показываем: она у каждого своя, в неё не положить таймкоды работы и
 * она не умеет наших горячих клавиш.
 *
 * Рамку задаёт не файл, а место на странице, как у YouTube: плеер занимает ровно
 * тот прямоугольник строго 16/9, что и пустая пунктирная рамка «разбора пока нет»
 * (`.video` в `WorkMedia`). Кадр вписывается целиком (`contain`): запись 16/9
 * ложится без полей, другая пропорция получает полосы внутри рамки, но не обрезку.
 *
 * Пункта «Качество» в настройках НЕТ намеренно: разбор лежит одним файлом, вторых
 * дорожек не существует. Появятся (транскодирование при заливке) — тогда и меню.
 *
 * `preload="metadata"` — тянем только заголовок файла: разборы тяжёлые, и качать их
 * целиком при открытии страницы незачем, пока ученик не нажал play.
 */

/** Запрос перемотки от панели таймкодов. `nonce` меняется ТОЛЬКО по клику ученика:
 *  позиция плеера живёт внутри него, и перематывать на каждый ререндер нельзя. */
export interface SeekRequest {
  seconds: number;
  nonce: number;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
/** Насколько прыгают стрелки и j/l — как на YouTube. */
const STEP_SMALL = 5;
const STEP_BIG = 10;
/** Через сколько панель прячется при неподвижной мыши во время воспроизведения. */
const HIDE_AFTER_MS = 2500;

const VOLUME_KEY = 'sfc:player:volume';
const RATE_KEY = 'sfc:player:rate';

/** Запомненное число из localStorage. Хранилище может быть недоступно (приватное
 *  окно, запрет на данные сайта), поэтому молча падаем на значение по умолчанию. */
function remembered(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
  } catch {
    return fallback;
  }
}

function remember(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* не беда: громкость просто не переживёт перезагрузку */
  }
}

const svgBase = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15a1 1 0 0 0 1.52.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z" />
    </svg>
  );
}
function IconReplay() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}
function IconPause() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}
function IconVolume({ muted }: { muted: boolean }) {
  return (
    <svg {...svgBase} aria-hidden="true">
      <path d="M5 9v6h4l5 4V5L9 9H5z" />
      {muted ? (
        <>
          <path d="M17 9l4 6" />
          <path d="M21 9l-4 6" />
        </>
      ) : (
        <>
          <path d="M17 9a4 4 0 0 1 0 6" />
          <path d="M19.5 7a7 7 0 0 1 0 10" />
        </>
      )}
    </svg>
  );
}
function IconGear() {
  return (
    <svg {...svgBase} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
function IconExpand({ exit }: { exit: boolean }) {
  return (
    <svg {...svgBase} aria-hidden="true">
      {exit ? (
        <>
          <path d="M9 4v5H4" />
          <path d="M15 4v5h5" />
          <path d="M9 20v-5H4" />
          <path d="M15 20v-5h5" />
        </>
      ) : (
        <>
          <path d="M4 9V4h5" />
          <path d="M20 9V4h-5" />
          <path d="M4 15v5h5" />
          <path d="M20 15v5h-5" />
        </>
      )}
    </svg>
  );
}

/** Индекс главы, которая уже началась к моменту `seconds`, или -1, если видео ещё
 *  до первого таймкода (первая глава не обязана начинаться с нуля). Запас 0.25 с:
 *  после перемотки на таймкод `currentTime` бывает на долю секунды раньше метки. */
function chapterAt(marks: number[], seconds: number): number {
  let index = -1;
  for (let i = 0; i < marks.length; i++) if (seconds + 0.25 >= marks[i]) index = i;
  return index;
}

/** Доля 0..1 по позиции указателя внутри дорожки. */
function ratioAt(track: HTMLElement, clientX: number): number {
  const box = track.getBoundingClientRect();
  if (box.width === 0) return 0;
  return Math.min(1, Math.max(0, (clientX - box.left) / box.width));
}

/**
 * Позиция разбора для пары «плеер + панель таймкодов».
 *
 * Разделение важное: `at` это ПОДСВЕЧЕННАЯ в панели глава, и её двигает само
 * воспроизведение; `seek` это ЗАПРОС перемотки, и он меняется только по клику
 * ученика. Если бы плеер перематывался на каждое изменение `at`, подсветка,
 * идущая за видео, тут же возвращала бы его на начало главы.
 */
export function useRazborPosition(timecodes: Timecode[]) {
  const [at, setAt] = useState(0);
  const [seek, setSeek] = useState<SeekRequest | null>(null);
  const seekTo = useCallback(
    (index: number) => {
      setAt(index);
      setSeek((prev) => ({
        seconds: toSeconds(timecodes[index]?.time ?? '0'),
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    },
    [timecodes],
  );
  return { at, setAt, seek, seekTo };
}

export function VideoPlayer({
  src,
  label,
  chapters = [],
  seek = null,
  onChapterChange,
  onSourceExpired,
}: {
  src: string;
  /** Доступная подпись плеера: что это за разбор. */
  label: string;
  /** Таймкоды работы: ими линия делится на главы, как на YouTube. */
  chapters?: Timecode[];
  /** Перемотка по клику в панели таймкодов. */
  seek?: SeekRequest | null;
  /** Воспроизведение перешло в другую главу (подсветка в панели идёт за видео). */
  onChapterChange?: (index: number) => void;
  /** Видео не загрузилось. Чаще всего протухла подписанная ссылка (живёт 6 ч, а
   *  вкладку оставляют открытой на ночь): экран перезапрашивает разбор, и плеер
   *  продолжает со свежей ссылкой с того же места. */
  onSourceExpired?: () => Promise<void>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(false);
  /** Видео досмотрено до конца: кнопки предлагают посмотреть заново, как на YouTube. */
  const [ended, setEnded] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(() => remembered(VOLUME_KEY, 1, 0, 1));
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(() => remembered(RATE_KEY, 1, 0.25, 2));
  const [fullscreen, setFullscreen] = useState(false);
  const [menu, setMenu] = useState(false);
  /** Список глав поверх видео (как «Главы» на YouTube), открывается из панели. */
  const [chaptersOpen, setChaptersOpen] = useState(false);
  // При загрузке с мышью панель спрятана (появится при наведении), а на сенсорном
  // экране видна: наведения там нет, и без неё непонятно, где запуск.
  const [idle, setIdle] = useState(
    () => typeof window === 'undefined' || !window.matchMedia('(hover: none)').matches,
  );
  const [scrubbing, setScrubbing] = useState(false);
  /** Видео ждёт данные (перемотка в нескачанное, медленная сеть): крутим кольцо. */
  const [buffering, setBuffering] = useState(false);
  const bufferTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Видео не загрузилось и после повтора: вместо кадра сообщение и кнопка. */
  const [failed, setFailed] = useState(false);
  /** Тихий повтор со свежей ссылкой уже был: второй раз ошибку показываем. */
  const retried = useRef(false);
  /** Откуда и в каком состоянии продолжить, когда файл загрузится заново. */
  const resume = useRef<{ time: number; play: boolean } | null>(null);
  /** Текущая ссылка: после перезапроса сравниваем, пришла ли новая. */
  const srcRef = useRef(src);
  srcRef.current = src;
  /** Подсказка над линией: куда попадёт клик. null — указателя на линии нет. */
  const [hoverAt, setHoverAt] = useState<number | null>(null);

  /** Секунды начала каждой главы (главы приходят уже по возрастанию времени). */
  const marks = chapters.map((c) => toSeconds(c.time));

  /* ── Громкость и скорость: ставим на элемент и запоминаем ──────────────────── */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = muted;
    remember(VOLUME_KEY, volume);
  }, [volume, muted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // `defaultPlaybackRate` тоже: при смене ссылки браузер перезагружает файл и
    // сбрасывает скорость на неё, и меню показывало бы 1.5×, а видео шло на 1×.
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
    remember(RATE_KEY, rate);
  }, [rate]);

  // Ссылка сменилась (экран перезапросил разбор: после правки редактором или
  // со свежей подписью). Файл перезагрузится с нуля, поэтому продолжаем с того
  // же места и в том же состоянии. Если продолжение уже задал повтор после
  // ошибки (`reloadSource`), оставляем его.
  const prevSrc = useRef(src);
  useLayoutEffect(() => {
    if (prevSrc.current === src) return;
    prevSrc.current = src;
    if (!resume.current) resume.current = { time: current, play: playing };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- только на смену ссылки
  }, [src]);

  /* ── Перемотка по клику в панели таймкодов ────────────────────────────────── */
  // Реагируем на `nonce`, а не на секунды: один и тот же таймкод можно нажать
  // дважды, и оба раза это осмысленная перемотка (вернуться к началу главы).
  const nonce = seek?.nonce ?? null;
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video || seek === null) return;
    // Фокус переезжает в плеер, как на YouTube после клика по главе: иначе он
    // оставался на кнопке таймкода, и пробел нажимал её снова вместо паузы.
    wrapRef.current?.focus({ preventScroll: true });
    // Клик по главе ещё и запускает видео, как на YouTube: иначе на паузе и до
    // первого запуска перемотка была незаметна под большой кнопкой «play».
    const jump = () => {
      video.currentTime = seek.seconds;
      if (video.paused) void video.play().catch(() => setPlaying(false));
    };
    if (video.readyState >= 1) {
      jump();
      return;
    }
    video.addEventListener('loadedmetadata', jump, { once: true });
    return () => video.removeEventListener('loadedmetadata', jump);
    // seek целиком в зависимости не берём: ссылка на объект меняется и без клика.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  /* ── Полноэкранный режим ──────────────────────────────────────────────────── */
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (document.fullscreenElement === wrap) {
      void document.exitFullscreen();
      return;
    }
    // Safari на iPhone не разворачивает на весь экран обычный блок, только само
    // видео (`webkitEnterFullscreen`), и тогда кадр идёт с системными кнопками.
    // Так же поступает и YouTube в мобильном браузере.
    if (!document.fullscreenEnabled || typeof wrap.requestFullscreen !== 'function') {
      const video = videoRef.current as
        (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
      video?.webkitEnterFullscreen?.();
      return;
    }
    void wrap.requestFullscreen().catch(() => setFullscreen(false));
  }, []);

  /* ── Нижняя панель: появляется при наведении, как на YouTube ─────────────── */
  // Мышь над кадром: панель видна; на паузе стоит, пока мышь над видео, а во
  // время просмотра прячется через 2.5 с покоя. Мышь ушла: панель прячется сразу.
  // Палец (наведения нет): тап показывает и прячет панель, на паузе она стоит до
  // следующего тапа. Клавиши показывают её ненадолго, а при переходе по кнопкам
  // с Tab она видна всё время, пока фокус внутри. Крупных кнопок по центру
  // кадра нет: запуск только кнопкой в панели.
  const [hovered, setHovered] = useState(false);
  const [keyFocus, setKeyFocus] = useState(false);
  const touchMode = useRef(false);
  const wake = useCallback(() => {
    setIdle(false);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
    // На паузе палец сам решает, когда спрятать панель (следующим тапом).
    if (touchMode.current && videoRef.current?.paused) return;
    hideTimer.current = setTimeout(() => setIdle(true), HIDE_AFTER_MS);
  }, []);
  const sleep = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
    setIdle(true);
  };

  useEffect(() => () => void (hideTimer.current && clearTimeout(hideTimer.current)), []);

  // Меню настроек закрывается касанием или кликом мимо него, как на YouTube.
  // Иначе оно висело открытым, а с ним и панель, которая при открытом меню не
  // прячется никогда.
  const menuRef = useRef<HTMLDivElement>(null);
  const gearRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Открыли меню: фокус на выбранную скорость, дальше стрелками (WAI-ARIA menu).
  useEffect(() => {
    if (!menu) return;
    listRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [menu]);
  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(listRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      event.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(items.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false);
      gearRef.current?.focus();
    } else if (event.key === 'Tab') setMenu(false);
  };
  const swallowClick = useRef(false);
  useEffect(() => {
    if (!menu) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      setMenu(false);
      // Клик по кадру при открытом меню только закрывает меню, паузу не ставит.
      if (videoRef.current?.contains(target)) swallowClick.current = true;
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [menu]);

  // Прячем панель, только когда видео реально идёт и ученик ничего не делает: на
  // паузе, в открытом меню и при перетаскивании ползунка она нужна на месте.
  const controlsHidden = !(
    !idle ||
    (hovered && !playing) ||
    keyFocus ||
    menu ||
    chaptersOpen ||
    scrubbing ||
    hoverAt !== null ||
    failed
  );

  /* ── Главы поверх видео ───────────────────────────────────────────────────── */
  // Как на YouTube: во весь экран название текущей главы в панели становится
  // кнопкой и открывает список всех глав справа поверх кадра. В обычном режиме
  // он не нужен: панель таймкодов и так видна рядом с видео (на телефоне под ним).
  const canOpenChapters = chapters.length > 0 && fullscreen;
  useEffect(() => {
    if (!canOpenChapters) setChaptersOpen(false);
  }, [canOpenChapters]);
  const chaptersListRef = useRef<HTMLUListElement>(null);
  // Открыли список: текущая глава сразу на виду.
  useEffect(() => {
    if (!chaptersOpen) return;
    const list = chaptersListRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (list && row) list.scrollTop = Math.max(0, row.offsetTop - list.clientHeight / 3);
  }, [chaptersOpen]);

  /* ── Касания (телефон, планшет), как в мобильном YouTube ──────────────────── */
  // Тап по кадру показывает или прячет панель, а не ставит паузу: пауза у пальца
  // под рукой в центре кадра. Двойной тап по левой или правой трети кадра
  // перематывает на 10 секунд. Мышь ведёт себя по-старому: клик это пауза.
  const pointerType = useRef('mouse');
  const lastTap = useRef<{ at: number; zone: 'left' | 'center' | 'right' } | null>(null);
  const onVideoClick = (event: ReactMouseEvent<HTMLVideoElement>) => {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    if (pointerType.current !== 'touch') {
      togglePlay();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const zone = x < 1 / 3 ? 'left' : x > 2 / 3 ? 'right' : 'center';
    const now = Date.now();
    const prev = lastTap.current;
    lastTap.current = { at: now, zone };
    if (prev && now - prev.at < 350 && zone !== 'center' && zone === prev.zone) {
      seekBy(zone === 'left' ? -STEP_BIG : STEP_BIG);
      wake();
      return;
    }
    if (controlsHidden) wake();
    else sleep();
  };

  /* ── Команды плеера ───────────────────────────────────────────────────────── */
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  }, []);

  const seekBy = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(video.duration || 0, Math.max(0, video.currentTime + delta));
  }, []);

  const seekToSeconds = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(video.duration || 0, Math.max(0, seconds));
  }, []);

  /** Последняя слышимая громкость: к ней возвращает «Включить звук», если
   *  ползунок довели до нуля (иначе кнопка снимала бы «без звука» при громкости 0
   *  и звука всё равно не было бы). */
  const audible = useRef(volume > 0 ? volume : 1);

  const changeVolume = useCallback((next: number) => {
    const value = Math.min(1, Math.max(0, next));
    setVolume(value);
    if (value > 0) audible.current = value;
    // Громкость крутили руками — значит, звук нужен: снимаем «без звука».
    if (value > 0) setMuted(false);
  }, []);

  /** Кнопка звука и клавиша M, как на YouTube: тишина (выключено или ноль на
   *  ползунке) → звук на прежней громкости; звук → без звука. */
  const toggleMute = useCallback(() => {
    if (muted || volume === 0) {
      setMuted(false);
      if (volume === 0) setVolume(audible.current);
    } else {
      setMuted(true);
    }
  }, [muted, volume]);

  /* ── События самого <video> ───────────────────────────────────────────────── */
  /** Длительность ещё выясняем прыжком в конец файла (см. `onLoadedMetadata`). */
  const probing = useRef(false);

  /** Файл готов: продолжить с запомненного места, если оно есть. */
  const applyResume = (video: HTMLVideoElement) => {
    video.playbackRate = rate;
    const from = resume.current;
    if (!from) return;
    resume.current = null;
    video.currentTime = from.time;
    if (from.play) void video.play().catch(() => setPlaying(false));
  };

  const onLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    // Файл загрузился: следующая ошибка снова заслуживает тихого повтора.
    retried.current = false;
    setFailed(false);
    // У webm, записанного прямо в браузере, длительности в заголовке нет
    // (`Infinity`), и время показывалось как «Infinity:NaN:NaN». Известный приём:
    // прыжок далеко за конец заставляет браузер дочитать файл и узнать длину,
    // после чего `durationchange` возвращает нас в начало.
    if (!Number.isFinite(video.duration)) {
      probing.current = true;
      video.currentTime = 1e101;
      return;
    }
    setDuration(video.duration);
    applyResume(video);
  };

  const onDurationChange = () => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    setDuration(video.duration);
    if (!probing.current) return;
    probing.current = false;
    video.currentTime = 0;
    applyResume(video);
  };

  /** Загрузить файл заново со свежей ссылкой, продолжив с того же места. Если
   *  экран отдал ту же ссылку (перезапрос не удался), перечитываем её сами. */
  const reloadSource = async (play: boolean) => {
    const video = videoRef.current;
    if (!video) return;
    resume.current = { time: video.currentTime || current, play };
    const before = srcRef.current;
    try {
      await onSourceExpired?.();
    } catch {
      /* перезапрос не удался: попробуем ту же ссылку */
    }
    if (srcRef.current === before) video.load();
  };

  // Кольцо показываем с задержкой: короткая перемотка по уже скачанному иначе
  // давала бы мигание на долю секунды.
  const startBuffering = () => {
    if (probing.current) return;
    if (bufferTimer.current) return;
    bufferTimer.current = setTimeout(() => setBuffering(true), 200);
  };
  const stopBuffering = () => {
    if (bufferTimer.current) clearTimeout(bufferTimer.current);
    bufferTimer.current = null;
    setBuffering(false);
  };
  useEffect(() => () => void (bufferTimer.current && clearTimeout(bufferTimer.current)), []);

  const onError = () => {
    stopBuffering();
    const wasPlaying = playing;
    setPlaying(false);
    if (!retried.current) {
      retried.current = true;
      void reloadSource(wasPlaying);
      return;
    }
    resume.current = null;
    setFailed(true);
  };

  const retry = () => {
    setFailed(false);
    retried.current = true;
    void reloadSource(true);
  };

  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || probing.current) return;
    setCurrent(video.currentTime);
    // Скачанное считаем от текущего места: после перемотки вперёд скачанных
    // кусков несколько, и конец последнего из них показывал бы «загружено» там,
    // где данных под ползунком нет. Нет куска под ползунком: впереди ничего.
    const at = video.currentTime;
    let ahead = at;
    for (let i = 0; i < video.buffered.length; i++) {
      if (video.buffered.start(i) <= at + 0.5 && at <= video.buffered.end(i)) {
        ahead = video.buffered.end(i);
      }
    }
    setBuffered(ahead);
    if (!onChapterChange || marks.length === 0) return;
    // Последняя глава, которая уже началась (-1 до первого таймкода). Подсветку в
    // панели двигает видео, а не клик, поэтому наверх идёт только индекс.
    onChapterChange(chapterAt(marks, video.currentTime));
  };

  /* ── Линия прогресса ──────────────────────────────────────────────────────── */
  // Перетаскивание как на YouTube: линия и время сразу идут за указателем
  // (`scrubAt`), видео на это время на паузе, а перемотка к серверу уходит не
  // чаще, чем он успевает ответить: пока идёт одна, следующая ждёт в
  // `pendingSeek`. Раньше каждое движение мыши было отдельным запросом куска
  // файла, и на тяжёлом разборе это тормозило.
  const [scrubAt, setScrubAt] = useState<number | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const playAfterScrub = useRef(false);

  const scrubSeek = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    if (video.seeking) pendingSeek.current = seconds;
    else video.currentTime = seconds;
  };
  const onSeeked = () => {
    stopBuffering();
    const video = videoRef.current;
    const next = pendingSeek.current;
    if (video && next !== null) {
      pendingSeek.current = null;
      video.currentTime = next;
    }
  };

  const secondsAt = (clientX: number): number | null => {
    const track = trackRef.current;
    if (!track || duration === 0) return null;
    return ratioAt(track, clientX) * duration;
  };

  const onTrackDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    const seconds = secondsAt(event.clientX);
    if (!video || seconds === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setScrubbing(true);
    playAfterScrub.current = !video.paused;
    video.pause();
    setScrubAt(seconds);
    scrubSeek(seconds);
  };
  const onTrackMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const seconds = secondsAt(event.clientX);
    if (seconds === null) return;
    setHoverAt(seconds);
    if (!scrubbing) return;
    setScrubAt(seconds);
    scrubSeek(seconds);
  };
  const onTrackUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!scrubbing) return;
    setScrubbing(false);
    const video = videoRef.current;
    const seconds = secondsAt(event.clientX) ?? scrubAt;
    setScrubAt(null);
    if (!video || seconds === null) return;
    // Отпустили: точное место важнее очереди, поэтому ставим его сразу.
    pendingSeek.current = null;
    video.currentTime = seconds;
    setCurrent(seconds);
    if (playAfterScrub.current) void video.play().catch(() => setPlaying(false));
  };

  // Пока видео идёт, позицию берём на каждом кадре экрана: `timeupdate` приходит
  // всего около 4 раз в секунду, и полоса с временем двигались бы рывками.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video) setCurrent(video.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  /* ── Подсказка поверх кадра (как у YouTube) ───────────────────────────────── */
  // Клавиша сработала, а панель может быть спрятана: короткая плашка говорит, что
  // произошло. Перемотка показывается сбоку (куда прыгнули), громкость, скорость
  // и звук сверху по центру. Кнопок по центру кадра нет намеренно.
  const [toast, setToast] = useState<{
    text: string;
    side: 'left' | 'right' | 'top';
    id: number;
  } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = (text: string, side: 'left' | 'right' | 'top' = 'top') => {
    setToast((prev) => ({ text, side, id: (prev?.id ?? 0) + 1 }));
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 700);
  };
  useEffect(() => () => void (toastTimer.current && clearTimeout(toastTimer.current)), []);

  /* ── Горячие клавиши ──────────────────────────────────────────────────────── */
  // Как на YouTube: клавиши работают со всей страницы, а не только в фокусе плеера.
  // Буквы берём по физической клавише (`event.code`), поэтому они работают в
  // любой раскладке. Не трогаем набор текста (ответ задачи, форма редактора) и
  // сочетания с Cmd/Alt (команды браузера). Пробел внутри плеера всегда пауза,
  // даже если фокус на его кнопке: после клика мышью по «во весь экран» или
  // «звуку» фокус остаётся на ней, и пробел нажимал её снова (выходил из полного
  // экрана). Кнопку с клавиатуры нажимает Enter. Вне плеера пробел на чужой
  // кнопке или ссылке нажимает её. Стрелки вверх и вниз меняют громкость только в
  // фокусе плеера, иначе листают страницу. Обработчик в ref, чтобы слушатель
  // документа видел свежее состояние.
  const onKey = useRef<(event: KeyboardEvent) => void>(() => {});
  onKey.current = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.altKey) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    const inside = !!target && !!wrapRef.current?.contains(target);
    const range = inside && target instanceof HTMLInputElement && target.type === 'range';
    const typing =
      !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (typing && !range) return;
    // В открытом меню скорости свои клавиши (стрелки, Esc), см. `onMenuKey`.
    if (target?.closest('[role="menu"]')) return;
    const { code } = event;
    // Ползунок громкости сам двигается стрелками.
    if (range && code.startsWith('Arrow')) return;
    const handled = () => {
      event.preventDefault();
      wake();
    };
    const video = videoRef.current;

    // Ctrl+←/→: предыдущая и следующая глава. Остальные сочетания с Ctrl не наши.
    if (event.ctrlKey) {
      if ((code === 'ArrowLeft' || code === 'ArrowRight') && video && marks.length > 0) {
        handled();
        const at = chapterAt(marks, video.currentTime);
        // Назад: к началу текущей главы, а если мы в первых 2 с главы, к прошлой.
        const back = at >= 0 && video.currentTime - marks[at] > 2 ? at : Math.max(0, at - 1);
        const i = code === 'ArrowRight' ? Math.min(marks.length - 1, at + 1) : back;
        seekToSeconds(marks[i]);
        flash(chapters[i]?.label ?? '', code === 'ArrowRight' ? 'right' : 'left');
      }
      return;
    }

    if (code === 'Space' || code === 'KeyK') {
      if (code === 'Space' && !inside) {
        const control = target?.closest('button, a[href], summary, [role="button"], [role="tab"]');
        if (control) return;
      }
      // Зажатый пробел не должен мигать паузой; прокрутку страницы всё равно гасим.
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      handled();
      togglePlay();
    } else if (code === 'ArrowRight' || code === 'ArrowLeft') {
      handled();
      const forward = code === 'ArrowRight';
      seekBy(forward ? STEP_SMALL : -STEP_SMALL);
      flash(`${STEP_SMALL} с`, forward ? 'right' : 'left');
    } else if (code === 'KeyL' || code === 'KeyJ') {
      handled();
      const forward = code === 'KeyL';
      seekBy(forward ? STEP_BIG : -STEP_BIG);
      flash(`${STEP_BIG} с`, forward ? 'right' : 'left');
    } else if ((code === 'ArrowUp' || code === 'ArrowDown') && (inside || fullscreen)) {
      handled();
      const next = Math.min(1, Math.max(0, volume + (code === 'ArrowUp' ? 0.05 : -0.05)));
      changeVolume(next);
      flash(`${Math.round(next * 100)}%`);
    } else if (code === 'KeyM') {
      if (event.repeat) return;
      handled();
      const silent = muted || volume === 0;
      toggleMute();
      flash(silent ? `${Math.round((volume || audible.current) * 100)}%` : 'Без звука');
    } else if (code === 'KeyF') {
      if (event.repeat) return;
      handled();
      toggleFullscreen();
    } else if (code === 'Escape' && chaptersOpen) {
      handled();
      setChaptersOpen(false);
    } else if (code === 'Escape' && menu) {
      handled();
      setMenu(false);
    } else if (code === 'Home' || code === 'End') {
      handled();
      seekToSeconds(code === 'Home' ? 0 : duration);
    } else if (/^(Digit|Numpad)[0-9]$/.test(code)) {
      handled();
      seekToSeconds((duration * Number(code.slice(-1))) / 10);
    } else if ((code === 'Comma' || code === 'Period') && event.shiftKey) {
      // Shift+, и Shift+. (в русской раскладке Б и Ю): скорость, как на YouTube.
      handled();
      const step = code === 'Period' ? 1 : -1;
      const next =
        SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, SPEEDS.indexOf(rate) + step))] ?? 1;
      setRate(next);
      flash(next === 1 ? 'Обычная скорость' : `${next}×`);
    } else if ((code === 'Comma' || code === 'Period') && video?.paused) {
      // На паузе , и . шагают на кадр назад и вперёд (кадр считаем за 1/30 с).
      handled();
      seekBy(code === 'Period' ? 1 / 30 : -1 / 30);
    }
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey.current(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);

  // Что показывать: во время перетаскивания место под указателем, иначе видео.
  const shown = scrubAt ?? current;
  const progress = duration > 0 ? shown / duration : 0;
  const playedChapter = chapters[chapterAt(marks, shown)] ?? null;
  const hoverChapter = hoverAt === null ? null : (chapters[chapterAt(marks, hoverAt)] ?? null);
  // Куски линии. Если первый таймкод не с нуля, перед ним стоит безымянный кусок
  // от начала видео: иначе первые секунды на линии не рисовались бы вовсе, а
  // ползунок уезжал бы относительно кусков. Без таймкодов линия одна сплошная.
  const starts = marks.length === 0 || marks[0] > 0 ? [0, ...marks] : marks;

  return (
    <div
      ref={wrapRef}
      className={`${styles.player}${controlsHidden ? ` ${styles.quiet}` : ''}${
        fullscreen ? ` ${styles.full}` : ''
      }`}
      role="region"
      aria-label={label}
      tabIndex={0}
      onPointerDown={(e) => {
        touchMode.current = e.pointerType === 'touch';
      }}
      onPointerMove={(e) => {
        // Палец двигается только во время тапа или свайпа, это не наведение.
        if (e.pointerType === 'touch') return;
        touchMode.current = false;
        setHovered(true);
        wake();
      }}
      // После каждого касания браузер шлёт «указатель ушёл»: для пальца это не
      // уход с кадра, иначе панель пряталась бы сразу после тапа.
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return;
        setHovered(false);
        sleep();
      }}
      // Фокус с клавиатуры внутри плеера (Tab по кнопкам): панель должна быть
      // видна, иначе фокус стоял бы на невидимой кнопке. Программный фокус на
      // самой обёртке (после клика по таймкоду) сюда не относится.
      // Клик мышью или пальцем по кнопке плеера возвращает фокус на сам плеер, как
      // на YouTube. Иначе он оставался на кнопке, и следующая клавиша рисовала
      // вокруг неё обводку. `detail === 0` это нажатие с клавиатуры (Enter): тогда
      // фокус остаётся на кнопке, чтобы было видно, где ты. Обработчик на всплытии,
      // то есть после самой кнопки; меню скорости при открытии переводит фокус на
      // пункт уже своим эффектом, позже.
      onClick={(e) => {
        if (e.detail === 0 || e.target === e.currentTarget) return;
        e.currentTarget.focus({ preventScroll: true });
      }}
      onFocus={(e) => {
        if (e.target !== e.currentTarget && e.target.matches(':focus-visible')) setKeyFocus(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyFocus(false);
      }}
    >
      {/* Сцена: кадр, кнопки поверх него и нижняя панель. Рядом с ней выезжает
          колонка глав, и сцена сужается, как на YouTube: список не накрывает
          видео, а отодвигает его. */}
      <div className={styles.stage}>
        <video
          ref={videoRef}
          className={styles.video}
          // `#t=0.1`: обложки у разборов нет, и Safari до запуска показывал чёрный
          // прямоугольник. С фрагментом браузер подгружает и рисует кадр с начала.
          // На запрос он не влияет: часть после `#` на сервер не уходит.
          src={`${src}#t=0.1`}
          preload="metadata"
          playsInline
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onProgress={onTimeUpdate}
          onDurationChange={onDurationChange}
          onPlay={() => {
            setPlaying(true);
            setEnded(false);
            wake();
          }}
          onPause={() => {
            setPlaying(false);
            wake();
          }}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            wake();
            // Последний кадр: дотягиваем позицию и подсветку главы до конца, иначе
            // они замирали на последнем timeupdate за долю секунды до финала.
            onTimeUpdate();
          }}
          onError={onError}
          onWaiting={startBuffering}
          onSeeking={() => {
            setEnded(false);
            startBuffering();
          }}
          onPlaying={stopBuffering}
          onSeeked={onSeeked}
          onCanPlay={stopBuffering}
          onPointerDown={(e) => {
            pointerType.current = e.pointerType;
          }}
          onClick={onVideoClick}
          onDoubleClick={() => {
            if (pointerType.current !== 'touch') toggleFullscreen();
          }}
        />

        {failed && (
          <div className={styles.failed} role="alert">
            <p className={styles.failedText}>Не получилось загрузить разбор</p>
            <p className={styles.failedHint}>Проверь интернет и попробуй ещё раз.</p>
            <button type="button" className={styles.failedBtn} onClick={retry}>
              Попробовать ещё раз
            </button>
          </div>
        )}

        {toast && (
          <span
            key={toast.id}
            className={`${styles.toast} ${
              toast.side === 'left'
                ? styles.toastLeft
                : toast.side === 'right'
                  ? styles.toastRight
                  : styles.toastTop
            }`}
            role="status"
          >
            {toast.side === 'left' && '« '}
            {toast.text}
            {toast.side === 'right' && ' »'}
          </span>
        )}

        {buffering && !failed && (
          <span className={styles.spinner} role="status" aria-label="Загрузка видео" />
        )}

        <div className={styles.bar} onPointerMove={wake}>
          <div
            ref={trackRef}
            className={styles.track}
            role="slider"
            tabIndex={0}
            aria-label="Позиция в разборе"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(shown)}
            aria-valuetext={`${formatTime(shown)} из ${formatTime(duration)}`}
            onPointerDown={onTrackDown}
            onPointerMove={onTrackMove}
            onPointerUp={onTrackUp}
            onPointerCancel={onTrackUp}
            onPointerLeave={() => setHoverAt(null)}
          >
            {/* Главы: линия режется по таймкодам работы (`starts`), между кусками
              зазор. У разбора без таймкодов остаётся одна сплошная полоса. */}
            <div className={styles.segments}>
              {starts.map((start, i) => {
                // Метка дальше конца видео (таймкоды набирали под другой файл) даёт
                // кусок нулевой ширины, а не отрицательной: линия не разъезжается.
                const end = duration || Infinity;
                const from = Math.min(start, end);
                const to = Math.min(i + 1 < starts.length ? starts[i + 1] : end, end);
                const width = duration > 0 ? ((to - from) / duration) * 100 : 100;
                const done = duration > 0 ? (shown - from) / Math.max(to - from, 0.001) : 0;
                const buf = duration > 0 ? (buffered - from) / Math.max(to - from, 0.001) : 0;
                return (
                  <div key={i} className={styles.segment} style={{ width: `${width}%` }}>
                    <span
                      className={styles.segBuffered}
                      style={{ transform: `scaleX(${Math.min(1, Math.max(0, buf))})` }}
                    />
                    <span
                      className={styles.segPlayed}
                      style={{ transform: `scaleX(${Math.min(1, Math.max(0, done))})` }}
                    />
                  </div>
                );
              })}
            </div>
            <span className={styles.thumb} style={{ left: `${progress * 100}%` }} />
            {hoverAt !== null && (
              <span
                className={styles.tip}
                style={{ left: `${duration > 0 ? (hoverAt / duration) * 100 : 0}%` }}
              >
                <span className={styles.tipTime}>{formatTime(hoverAt)}</span>
                {hoverChapter && <span className={styles.tipLabel}>{hoverChapter.label}</span>}
              </span>
            )}
          </div>

          <div className={styles.buttons}>
            <button
              type="button"
              className={styles.btn}
              aria-label={playing ? 'Пауза' : ended ? 'Смотреть заново' : 'Смотреть'}
              onClick={togglePlay}
            >
              {playing ? <IconPause /> : ended ? <IconReplay /> : <IconPlay />}
            </button>

            <div className={styles.volume}>
              <button
                type="button"
                className={styles.btn}
                aria-label={muted || volume === 0 ? 'Включить звук' : 'Выключить звук'}
                aria-pressed={muted || volume === 0}
                onClick={toggleMute}
              >
                <IconVolume muted={muted || volume === 0} />
              </button>
              <input
                className={styles.volumeRange}
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Громкость"
                aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)} процентов`}
                style={{ ['--fill' as string]: `${(muted ? 0 : volume) * 100}%` }}
                onChange={(e) => changeVolume(Number(e.target.value))}
              />
            </div>

            <span className={styles.time}>
              {formatTime(shown)} <span className={styles.timeTotal}>/ {formatTime(duration)}</span>
            </span>

            {/* Текущая глава подписью в панели: во весь экран боковой список таймкодов
              не виден, и без неё непонятно, какую задачу сейчас разбирают. */}
            {canOpenChapters ? (
              <button
                type="button"
                className={styles.chapterBtn}
                aria-expanded={chaptersOpen}
                aria-label={`${playedChapter ? `${playedChapter.label}. ` : ''}Все таймкоды`}
                onClick={() => setChaptersOpen((open) => !open)}
              >
                <span className={styles.chapterText}>{playedChapter?.label ?? 'Таймкоды'}</span>
                <svg {...svgBase} aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            ) : (
              playedChapter && <span className={styles.chapter}>{playedChapter.label}</span>
            )}

            <span className={styles.spacer} />

            <div className={styles.menuWrap} ref={menuRef}>
              <button
                ref={gearRef}
                type="button"
                className={styles.btn}
                aria-label="Настройки"
                aria-expanded={menu}
                aria-haspopup="menu"
                onClick={() => setMenu((open) => !open)}
              >
                <IconGear />
              </button>
              {menu && (
                <div
                  ref={listRef}
                  className={styles.menu}
                  role="menu"
                  aria-label="Скорость воспроизведения"
                  onKeyDown={onMenuKey}
                >
                  <p className={styles.menuHead}>Скорость</p>
                  {SPEEDS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      role="menuitemradio"
                      aria-checked={speed === rate}
                      tabIndex={speed === rate ? 0 : -1}
                      className={`${styles.menuItem}${speed === rate ? ` ${styles.menuOn}` : ''}`}
                      onClick={() => {
                        setRate(speed);
                        setMenu(false);
                        gearRef.current?.focus();
                      }}
                    >
                      {speed === 1 ? 'Обычная' : `${speed}×`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className={styles.btn}
              aria-label={fullscreen ? 'Выйти из полного экрана' : 'Во весь экран'}
              onClick={toggleFullscreen}
            >
              <IconExpand exit={fullscreen} />
            </button>
          </div>
        </div>
      </div>

      {canOpenChapters && (
        <aside
          className={`${styles.chapters}${chaptersOpen ? ` ${styles.chaptersOpen}` : ''}`}
          aria-label="Таймкоды"
        >
          <div className={styles.chaptersCard}>
            <div className={styles.chaptersHead}>
              <span>Таймкоды</span>
              <button
                type="button"
                className={styles.btn}
                aria-label="Закрыть таймкоды"
                onClick={() => setChaptersOpen(false)}
              >
                <svg {...svgBase} aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <ul className={styles.chaptersList} ref={chaptersListRef}>
              {chapters.map((c, i) => {
                const on = i === chapterAt(marks, shown);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={`${styles.chapterItem}${on ? ` ${styles.chapterOn}` : ''}`}
                      aria-current={on ? 'true' : undefined}
                      onClick={() => {
                        // Как клик по таймкоду в боковой панели: перемотка и запуск.
                        // Список остаётся открытым, как на YouTube.
                        const video = videoRef.current;
                        if (!video) return;
                        video.currentTime = marks[i];
                        if (video.paused) void video.play().catch(() => setPlaying(false));
                        onChapterChange?.(i);
                      }}
                    >
                      {/* Разметка как у боковой панели таймкодов на странице
                          (`.tcAllItem`): полоска слева, время крупно, подпись под
                          ним. Время пишем как в таймкоде («00:40»), как там же. */}
                      <span className={styles.chapterRail} aria-hidden="true" />
                      <span className={styles.chapterStack}>
                        <span className={styles.chapterTime}>{c.time}</span>
                        <span className={styles.chapterLabel}>{c.label}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      )}
    </div>
  );
}
