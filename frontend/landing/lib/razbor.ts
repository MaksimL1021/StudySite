/**
 * Общее для редактирования разбора: тип таймкода, перевод меток в текст и
 * обратно, что принимаем файлом и как показываем его размер.
 *
 * Разбор заводят из двух мест — полоса `VideoAdmin` (работа номера и готовый
 * вариант) и форма нового варианта, — и расходиться в мелочах они не должны:
 * что считать подписью метки, какие расширения предлагать, как называть размер.
 * Список расширений парный к `ALLOWED_VIDEO_SUFFIXES` в сервисе content.
 *
 * Метки набирают построчно, «время пробел подпись» («02:40 Задача 3»): их
 * переносят из описания видео целым куском, а не вводят по одной.
 */

/** Что предлагаем выбрать в файловом диалоге. */
export const RAZBOR_ACCEPT = '.mp4,.webm,.mov,.m4v';

export interface Timecode {
  time: string;
  label: string;
}

/** Метки в текст для textarea: по строке на метку. */
export function timecodesToText(timecodes: Timecode[]): string {
  return timecodes.map((t) => `${t.time} ${t.label}`).join('\n');
}

/** Время метки: «02:40», «2:40», «75:00» или «1:02:40». Секунды и минуты при часах
 *  двузначные и до 59: «00:75» это опечатка, а не минута с четвертью. */
const TIME_RE = /^(?:(\d{1,2}):([0-5]\d)|(\d{1,3})):([0-5]\d)$/;

/** «02:40» → 160, мусор → null. Строгий разбор: опечатку нельзя молча
 *  превращать в «0:00», иначе метка встаёт в начало видео. */
export function parseTime(time: string): number | null {
  const m = TIME_RE.exec(time.trim());
  if (!m) return null;
  const [, h, mWithH, mAlone, sec] = m;
  return h !== undefined
    ? Number(h) * 3600 + Number(mWithH) * 60 + Number(sec)
    : Number(mAlone) * 60 + Number(sec);
}

/** Метки по возрастанию времени, без неразборчивых и без повторов одного и того же
 *  момента. Так их и показываем, и сохраняем: плеер режет линию по порядку, и
 *  перепутанные метки давали бы куски отрицательной ширины. */
export function normalizeTimecodes(timecodes: Timecode[]): Timecode[] {
  const seen = new Set<number>();
  return timecodes
    .map((t) => ({ t, at: parseTime(t.time) }))
    .filter((x): x is { t: Timecode; at: number } => x.at !== null)
    .sort((a, b) => a.at - b.at)
    .filter(({ at }) => (seen.has(at) ? false : (seen.add(at), true)))
    .map(({ t }) => t);
}

/** Строки textarea без пустых, каждая на время и подпись. Строку без подписи
 *  («02:40») принимаем тоже: подпись подставляем сами. */
function splitLines(text: string): Timecode[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(' ');
      return at === -1
        ? { time: line, label: 'Разбор' }
        : { time: line.slice(0, at), label: line.slice(at + 1).trim() };
    });
}

/** Что не так с введёнными метками, словами для формы, или null. Проверяем до
 *  отправки: молча выкинутая метка потерялась бы, и редактор узнал бы об этом,
 *  только открыв разбор. */
export function timecodesError(text: string): string | null {
  const seen = new Map<number, string>();
  for (const t of splitLines(text)) {
    const at = parseTime(t.time);
    if (at === null) {
      return `«${t.time}» не похоже на время. Пиши как 02:40 или 1:02:40.`;
    }
    const twin = seen.get(at);
    if (twin !== undefined) return `Две метки на одно время: ${twin} и ${t.time}.`;
    seen.set(at, t.time);
  }
  return null;
}

/** Текст из textarea в метки, уже по возрастанию времени. Перед этим форма
 *  проверяет текст {@link timecodesError}. */
export function parseTimecodes(text: string): Timecode[] {
  return normalizeTimecodes(splitLines(text));
}

/** Размер выбранного файла словами. Разборы весят сотни мегабайт, но у мелкого
 *  файла «0 МБ» читалось бы как «файл битый», поэтому про такой говорим прямо. */
export function razborSize(file: File): string {
  const mb = file.size / 1024 / 1024;
  return mb < 1 ? 'меньше 1 МБ' : `${mb.toFixed(0)} МБ`;
}

/** «02:40» или «1:02:40» → секунды; мусор → 0. Для уже проверенных меток (см.
 *  {@link normalizeTimecodes}), поэтому падать на опечатке тут незачем. */
export function toSeconds(time: string): number {
  return parseTime(time) ?? 0;
}

/** Секунды → «2:40» или «1:02:40». Часы показываем, только если они есть: у
 *  разбора одной работы их не бывает, и «0:02:40» читалось бы длиннее, чем надо. */
export function formatTime(seconds: number): string {
  // Неизвестная длительность (`Infinity`, `NaN`) показывается нулём, а не
  // «Infinity:NaN:NaN».
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
