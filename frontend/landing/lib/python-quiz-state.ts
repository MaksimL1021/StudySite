/**
 * Состояние блока «Упражнения» курса Python между перезагрузками.
 *
 * Раньше оно жило только в памяти: перезагрузил страницу — и решённые задачи
 * снова выглядели нетронутыми, набранный ответ и написанный код пропадали.
 * Теперь всё это лежит в localStorage.
 *
 * Почему localStorage, а не сервис `progress` (там отметки «параграф прочитан»):
 * сохранять надо не только «решено/не решено», но и сам черновик — текст ответа,
 * код в редакторе, результаты прогона тестов. Хранилище прогресса держит
 * булевы отметки по ключу и такого не умеет. Цена решения: состояние своё на
 * каждом устройстве и браузере.
 */

/** Итог задачи: решена или последняя попытка неверная. Нет записи — не трогали. */
export type PyQuizResult = 'right' | 'wrong';

/** Итог одного теста задачи «код»: прошёл, неверный вывод или ошибка выполнения. */
export type TestRun = {
  input: string;
  expected: string;
  got: string;
  error: string | null;
  pass: boolean;
};

/** Черновик ответа на задачу.
 *
 *  `checked` — ответ отправлен и заблокирован до «ещё раз»; `code` — программа
 *  ученика в задаче «код» (её «проверить» не блокирует), пока её не трогали,
 *  `null`, и в редакторе стоит заготовка задачи; `runs` — результаты её
 *  последней проверки, `null` — ещё не проверяли; `again` — код после «Неверно»
 *  начали править, прошлые результаты устарели и ждут повторной «Проверить». */
export type QuizDraft = {
  picked: number[];
  value: string;
  checked: boolean;
  code: string | null;
  runs: TestRun[] | null;
  again: boolean;
};

export const EMPTY_DRAFT: QuizDraft = {
  picked: [],
  value: '',
  checked: false,
  code: null,
  runs: null,
  again: false,
};

const resultsKey = (courseId: string) => `sfc:python-quiz-results:${courseId}`;
const draftsKey = (courseId: string) => `sfc:python-quiz-drafts:${courseId}`;

/** Читаем защищённо: приватное окно, выключенное хранилище и битый JSON не
 *  должны ронять экран, в худшем случае упражнения просто начнутся заново. */
function read<T extends object>(key: string): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {} as T;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {} as T;
    return parsed as T;
  } catch {
    return {} as T;
  }
}

function write(key: string, value: object): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* хранилище недоступно или переполнено: состояние живёт до перезагрузки */
  }
}

export function loadQuizResults(courseId: string): Record<string, PyQuizResult> {
  return read<Record<string, PyQuizResult>>(resultsKey(courseId));
}

export function saveQuizResults(courseId: string, results: Record<string, PyQuizResult>): void {
  write(resultsKey(courseId), results);
}

export function loadQuizDrafts(courseId: string): Record<string, QuizDraft> {
  return read<Record<string, QuizDraft>>(draftsKey(courseId));
}

export function saveQuizDrafts(courseId: string, drafts: Record<string, QuizDraft>): void {
  write(draftsKey(courseId), drafts);
}
