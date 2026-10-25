/**
 * Данные экрана «План» флагманского курса («ЕГЭ по информатике под ключ»).
 * Плейсхолдер, пока курс-сервис не отдаёт реальный маршрут. Спека: Confluence
 * «Страница „План"».
 *
 * Модель: маршрут это упорядоченный список БЛОКОВ (карточек номеров, 19-21
 * объединены в один блок). Порядок блоков и число пар «КР+ДЗ» в каждом заданы
 * автором.
 *
 * Шкал в «Плане» ДВЕ, и они независимы:
 *   1. целевой балл (`Score`, ось «Выбери свой балл» в хиро) — им считается
 *      рекомендованный объём маршрута;
 *   2. рубежи набранных баллов (`MarkScore`, разделители внутри маршрута) —
 *      расставлены автором по конкретным номерам и стоят чаще.
 * Границы у них не совпадают (рубеж 85 идёт после №17, а цель 75 заканчивается
 * на №9), поэтому одной шкалой их описать нельзя.
 */

import { courseProfile, type CourseProfile } from './course-profile';
import { PYTHON_COURSE } from './python-course';

export type Score = '65' | '75' | '85' | '95';

/** Переключатель целевого балла, по возрастанию. */
export const SCORES: { value: Score; label: string }[] = [
  { value: '65', label: '65+' },
  { value: '75', label: '75+' },
  { value: '85', label: '85+' },
  { value: '95', label: '95+' },
];

/** Первый заход открывается на 95+ (максимально полный маршрут). */
export const DEFAULT_SCORE: Score = '95';

/** Балл рубежа внутри маршрута (подпись «Набрано N баллов»). */
export type MarkScore = '40' | '64' | '78' | '85' | '93' | '100';

/** Подпись рубежа в маршруте: «Набрано 64 балла». Склонение по последним цифрам
 * (11-14 — исключение, но в нашей шкале их нет; правило общее на будущее). */
export function scoreCaption(score: MarkScore): string {
  const n = Number(score);
  const tail = n % 100;
  const last = n % 10;
  const word =
    tail >= 11 && tail <= 14
      ? 'баллов'
      : last === 1
        ? 'балл'
        : last >= 2 && last <= 4
          ? 'балла'
          : 'баллов';
  return `Набрано ${n} ${word}`;
}

/** Блок маршрута = карточка номера. `id` совпадает с id карточки в numbers-data
 * («10», «19-21» …). `kr`/`dz` — сколько работ каждого типа (по числу пар
 * «КР+ДЗ»); `py` — сколько Python-подблоков вплетено под этим номером (см.
 * `PY_SUBBLOCKS` ниже; 0 у номеров без Python-контента). Названия самих работ
 * маршрут не знает: они живут в сервисе `content` (таблица `content_blocks`) и
 * правятся из админки. */
export type RouteBlock = { id: string; kr: number; dz: number; py: number };
/** Отрезок маршрута до очередного рубежа: блоки и балл, которым отрезок закрывается.
 * `score: null` — отрезок без рубежа (маршрут курса, который шкалой баллов не режется,
 * см. `PlanProfile.targetScore`). */
export type RouteTier = { score: MarkScore | null; blocks: RouteBlock[] };

/**
 * Python-подблоки (2-й уровень маршрута), привязанные к номеру: под карточкой этого
 * номера рендерятся полноширинные строки «Python · <название>» с галочкой справа
 * (в отличие от половинчатых КР/ДЗ). Порядок в массиве = порядок прохождения. Курс
 * вплетается по сложности номеров, поэтому нумерация оглавления (X.Y) и порядок вдоль
 * маршрута расходятся намеренно (напр. словари идут последними, после №27). Источник:
 * оглавление курса «Python с нуля». Длинного тире в названиях нет (копирайт сайта:
 * заменено двоеточием). Отметка на строке — не отдельная запись прогресса, а тот же
 * подблок курса «Python с нуля» (`pyCourseId`, namespace `python`): галочка тут и на
 * странице «Python» общая, а сама отметка идёт в готовность и объём наравне с КР/ДЗ
 * (см. `pyCourseId`/`blockChecked` ниже). */
// До первого кодового номера (№2) проходятся главы 1–7 целиком, кроме лямбд, функций
// высших порядков и рекурсии; они, словари, файлы и библиотеки идут позже, перед
// номерами, где впервые нужны.
const PY_SUBBLOCKS_RAW: Record<string, string[]> = {
  // 1. Введение
  '3': ['Прежде чем начать', 'Что такое Python', 'Установка и настройка среды'],
  // 2. Переменные и ввод-вывод данных
  '18': ['Переменные и присваивание', 'Ввод и вывод данных'],
  // 3. Типы данных
  '22': [
    'Что такое типы данных и зачем они нужны',
    'Целые и дробные числа: int и float',
    'Строки: str',
    'Логический тип: bool',
    'Преобразование типов',
  ],
  // 4. Условные и логические операторы
  '1': [
    'Условный оператор. Операторы сравнения. Каскадные и вложенные условные конструкции',
    'Логические операторы',
  ],
  // 5. Циклы for и while
  '4': ['Цикл for', 'Цикл while', 'Вложенные циклы'],
  // 6. Коллекции без словарей
  '7': ['Строки', 'Списки', 'Кортежи', 'Множества'],
  // 7. Функции без высших порядков, лямбд и рекурсии
  '11': [
    'Функции. Области видимости. Передача параметров в функции',
    'Позиционные и именованные аргументы',
    'Функция как тип, параметр и результат другой функции',
  ],
  // 9. Работа с библиотеками: до №14
  '5': ['Импорт модулей'],
  // 7.6: до №13
  '10': ['Рекурсия'],
  // 7.4 и 8. Работа с файлами: до №9
  '19-21': ['Функции высших порядков', 'Открытие и чтение файлов'],
  // 6.5: до №23
  '17': ['Словари'],
  // 7.5
  '25': ['Лямбда-функции'],
};

/** Названия подблоков, реально существующие в курсе «Python с нуля». */
const PY_KNOWN_TITLES = new Set(
  PYTHON_COURSE.flatMap((block) => block.subblocks.map((s) => s.title)),
);

/**
 * То же, но без названий, которых в курсе уже нет. Рукопись живёт своей жизнью
 * (главы переписывают, объединяют, выкидывают — так, напр., пропала глава 3
 * «Базовые типы данных»), и раньше такой рассинхрон валил весь экран: `pyCourseId`
 * бросал исключение, React ронял дерево, страница уходила в «Application error».
 * Теперь неизвестное название просто не показывается в маршруте — экран остаётся
 * рабочим, а рассинхрон видно в консоли разработчика.
 */
export const PY_SUBBLOCKS: Record<string, string[]> = Object.fromEntries(
  Object.entries(PY_SUBBLOCKS_RAW).map(([id, titles]) => {
    const known = titles.filter((t) => PY_KNOWN_TITLES.has(t));
    if (process.env.NODE_ENV !== 'production' && known.length !== titles.length) {
      const lost = titles.filter((t) => !PY_KNOWN_TITLES.has(t));
      console.warn(`plan-data: у номера ${id} нет подблоков «Python с нуля»: ${lost.join(', ')}`);
    }
    return [id, known];
  }),
);

/** Python-подблоки номера в порядке прохождения (пусто, если их нет). */
export function pySubblocks(id: string): string[] {
  return PY_SUBBLOCKS[id] ?? [];
}

/** Блок по id и числу пар «КР+ДЗ» (КР и ДЗ идут парами, поэтому их поровну).
 * `py` — не ручной вес, а фактическое число Python-подблоков этого номера
 * (`PY_SUBBLOCKS`), чтобы объём/готовность считали ровно то, что показано в
 * маршруте. */
function b(id: string, pairs: number): RouteBlock {
  return { id, kr: pairs, dz: pairs, py: pySubblocks(id).length };
}

/** Финальный порядок прохождения маршрута (сквозной, обеими шкалами не режется). */
const ORDER: RouteBlock[] = [
  b('3', 1),
  b('18', 1),
  b('22', 1),
  b('1', 1),
  b('4', 1),
  b('7', 2),
  b('11', 1),
  b('2', 1),
  b('15', 2),
  b('5', 2),
  b('14', 1),
  b('12', 1),
  b('6', 1),
  b('8', 1),
  b('10', 2),
  b('13', 1),
  b('16', 1),
  b('19-21', 2),
  b('9', 1),
  b('17', 1),
  b('23', 1),
  b('25', 5),
  b('27', 3),
  b('24', 6),
  b('26', 4),
];

/** Рубежи набранных баллов: разделитель ставится ПОСЛЕ блока `after`. Границы
 * заданы автором по конкретным номерам. */
// В комментарии — сколько номеров экзамена пройдено к рубежу (19–21 это три).
const MARKS: { score: MarkScore; after: string }[] = [
  { score: '40', after: '7' }, // 6 номеров
  { score: '64', after: '10' }, // 15
  { score: '78', after: '19-21' }, // 20
  { score: '85', after: '23' }, // 23
  { score: '93', after: '27' }, // 25
  { score: '100', after: '26' }, // 27
];

/** Сколько номеров экзамена нужно сделать на целевой балл (строка «Номера» в
 * прогресс-баре). Задано автором числом и от маршрута не зависит; 19–21 это три
 * номера экзамена. */
export const NUMBERS_FOR_SCORE: Record<Score, number> = {
  '65': 17,
  '75': 22,
  '85': 25,
  '95': 27,
};

/** Сколько КР (и столько же ДЗ) нужно на целевой балл: работы первых номеров
 * маршрута из `NUMBERS_FOR_SCORE`. На 85+ и 95+ в число входят оценки по номерам,
 * которые ещё дописываются (№23 ≈1 пара, №27 ≈3, см. `REWORK_NUMBERS`): дописали —
 * поправить число. */
export const WORKS_FOR_SCORE: Record<Score, number> = {
  '65': 21,
  '75': 25,
  '85': 34,
  '95': 44,
};

/** Пояснение под «?» у КР и ДЗ там, где в `WORKS_FOR_SCORE` сидят оценки, а не
 * реальные работы. Дописали работы №23/№27 — поправить число и убрать запись. */
const WORKS_ESTIMATE =
  'Из них 4 пока прикидка: работы №23 и №27 ещё готовятся. Заложили ≈1 работу на №23 и ≈3 на №27, когда они появятся, число уточнится.';

export const WORKS_ESTIMATE_HINT: Partial<Record<Score, string>> = {
  '85': WORKS_ESTIMATE,
  '95': WORKS_ESTIMATE,
};

/** Сколько Python-подблоков нужно на целевой балл: те, что стоят под первыми
 * номерами маршрута из `NUMBERS_FOR_SCORE` (см. `PY_SUBBLOCKS_RAW`). */
export const PYTHON_FOR_SCORE: Record<Score, number> = {
  '65': 24,
  '75': 27,
  '85': 28,
  '95': 28,
};

/** Последний блок маршрута на целевой балл (шкала оси в хиро). Рубежи маршрута
 * тут ни при чём: цель 75+ закрывается на №9, внутри отрезка рубежа 85. */
const SCORE_THROUGH: Record<Score, string> = {
  '65': '16',
  '75': '9',
  '85': '27',
  '95': '26',
};

/* ─────────────────────────── Профиль «Плана» курса ─────────────────────────── */
/**
 * Маршрут выше описан для флагмана («под ключ»): весь год, все номера, Python
 * вплетён по ходу. Остальные курсы идут по тому же контенту, но своим отрезком его,
 * поэтому «План» строится не из глобального `ORDER`, а из состава курса
 * (`courseProfile`): маршрут это те же блоки, отфильтрованные под курс.
 */

/** «План» курса: маршрут + флаги состава (см. `CourseProfile`). Порядок прохождения
 * всегда берётся из общего `ORDER` (он выстроен по сложности автором), а не по
 * возрастанию номера. */
export type PlanProfile = CourseProfile & { blocks: RouteBlock[] };

export function planProfile(courseId: string): PlanProfile {
  const profile = courseProfile(courseId);
  const numbers = profile.numbers;
  if (numbers === null) return { ...profile, blocks: ORDER };
  return {
    ...profile,
    // py: 0 у курса без Python — таких шагов в маршруте нет, значит и в объём они
    // не идут.
    blocks: ORDER.filter((x) => numbers.includes(x.id)).map((x) =>
      profile.python ? x : { ...x, py: 0 },
    ),
  };
}

/** Индекс блока в маршруте курса (-1, если такого нет). */
function blockIndex(blocks: RouteBlock[], blockId: string): number {
  return blocks.findIndex((x) => x.id === blockId);
}

/**
 * Маршрут курса, нарезанный рубежами баллов: каждый отрезок заканчивается своей
 * меткой. Рубеж, чей замыкающий номер в маршрут курса не попал, пропускается — иначе
 * урезанный маршрут получил бы пустые отрезки с подписями. Курс без шкалы баллов
 * (`targetScore: false`) идёт одним отрезком без подписи.
 */
export function routeTiers(profile: PlanProfile): RouteTier[] {
  if (!profile.targetScore) {
    return profile.blocks.length > 0 ? [{ score: null, blocks: profile.blocks }] : [];
  }
  const tiers: RouteTier[] = [];
  let from = 0;
  for (const mark of MARKS) {
    const to = blockIndex(profile.blocks, mark.after);
    if (to < from) continue;
    tiers.push({ score: mark.score, blocks: profile.blocks.slice(from, to + 1) });
    from = to + 1;
  }
  // Хвост после последнего рубежа (у флагмана его нет: маршрут кончается на «100»).
  if (from < profile.blocks.length) {
    tiers.push({ score: null, blocks: profile.blocks.slice(from) });
  }
  return tiers;
}

/** Все блоки маршрута курса по порядку. */
export function allBlocks(profile: PlanProfile): RouteBlock[] {
  return profile.blocks;
}

/** Блоки маршрута на целевой балл: всё до замыкающего блока этой цели включительно.
 * Курс без шкалы баллов рекомендует свой маршрут целиком. */
export function blocksUpTo(profile: PlanProfile, score: Score): RouteBlock[] {
  if (!profile.targetScore) return profile.blocks;
  const through = blockIndex(profile.blocks, SCORE_THROUGH[score]);
  return through < 0 ? profile.blocks : profile.blocks.slice(0, through + 1);
}

/** Накопительное число блоков до рубежа включительно (для подсветки «достигнуто»). */
export function tierCount(profile: PlanProfile, score: MarkScore): number {
  const mark = MARKS.find((m) => m.score === score);
  return mark ? blockIndex(profile.blocks, mark.after) + 1 : 0;
}

/** Название → id подблока курса «Python с нуля» (namespace `python`). PY_SUBBLOCKS
 * дублирует названия оттуда дословно (два порядка обхода одного контента — см.
 * комментарий выше), поэтому совпадение названия однозначно даёт канонический id. */
const PY_TITLE_TO_COURSE_ID: Record<string, string> = Object.fromEntries(
  PYTHON_COURSE.flatMap((block) => block.subblocks.map((s) => [s.title, s.id] as const)),
);

/** Канонический id Python-подблока номера в маршруте — id соответствующего подблока
 * курса «Python с нуля» (namespace `python`, напр. «3.5»), НЕ отдельный неймспейс.
 * Значит отметка «пройдено» на «Плане» и на странице «Python» — буквально одна и та
 * же запись прогресса: синхронизировать нечего, источник данных общий. */
export function pyCourseId(blockId: string, index: number): string {
  const title = pySubblocks(blockId)[index];
  const id = title ? PY_TITLE_TO_COURSE_ID[title] : undefined;
  if (!id) {
    throw new Error(`plan-data: нет подблока «Python с нуля» для «${title}» (номер ${blockId})`);
  }
  return id;
}

export type PlanTotals = { num: number; kr: number; dz: number; py: number };

/**
 * Готовность курса в процентах (0..100). Четыре категории (Номера, КР, ДЗ, Python)
 * весят ПОРОВНУ: доля каждой считается отдельно и обрезается сверху единицей, потом
 * доли усредняются. То есть перевыполнение в одной категории не добивает отставание
 * в другой, а общий процент не может превысить 100 (в отличие от прежнего единого
 * отношения «всё сделанное / весь объём», где номер, пройденный сверх плана, гнал
 * счётчик за 100%). Формула автора:
 *
 *   pct = Σ_i  0,25 · min(you_i, rec_i) / rec_i · 100        (i = Номера, КР, ДЗ, Python)
 *
 * Категория без рекомендации (rec = 0, напр. Python в курсе без Python) в среднее не
 * входит и вес не забирает — вес это 1 / (число активных категорий). На флагмане
 * активны все четыре, значит вес ровно 0,25, как на доске.
 *
 * Округляем к ближайшему, а НЕ вверх: метрика ограничена сотней, и ceil показал бы
 * «100%» уже на 99,x %, то есть соврал бы про полностью пройденный курс.
 */
export function readinessPct(you: PlanTotals, rec: PlanTotals): number {
  const categories: [you: number, rec: number][] = [
    [you.num, rec.num],
    [you.kr, rec.kr],
    [you.dz, rec.dz],
    [you.py, rec.py],
  ];
  const active = categories.filter(([, r]) => r > 0);
  if (active.length === 0) return 0;
  const share = active.reduce((acc, [y, r]) => acc + Math.min(y, r) / r, 0) / active.length;
  return Math.round(share * 100);
}

/** Предварительная дата ЕГЭ (информатика), к которой считает обратный отсчёт хиро. */
export const EXAM_AT = '2027-06-29T10:00:00+03:00';
export const EXAM_LABEL = '29 июня 2027, 10:00';
