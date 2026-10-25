/**
 * Запуск Python-кода ученика прямо в браузере: Pyodide (CPython, собранный в
 * WebAssembly) в отдельном Web Worker. Заглушка до серверной проверки: задачи «код»
 * в курсе Python проверяются здесь, бэкенд и база не участвуют.
 *
 * Почему воркер, а не основной поток: `while True:` у ученика иначе подвесил бы
 * вкладку. Воркер по таймауту просто убивается и при следующем запуске
 * поднимается заново. Pyodide (~10 МБ) грузится с CDN лениво, при первой проверке,
 * дальше браузер берёт его из кэша.
 */

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
/** Лимит на один прогон теста; загрузка самого Pyodide в него не входит. */
const RUN_TIMEOUT_MS = 3000;
const LOAD_TIMEOUT_MS = 60000;

// Код воркера строкой: отдельный файл пришлось бы класть в public/ и следить за
// путём, а так воркер собирается из Blob там, где нужен.
//
// input() подменяется: приглашение печатается и переводит строку, как в консоли, где
// ученик после ответа жмёт Enter. Без этого «Ваше имя: » и следующий вывод слипались
// в одну строку. Своё имя файла (<sfc>), чтобы кадр подмены не путал номер строки
// в shortError: там ищутся только кадры <exec>.
const INPUT_PATCH = `
import builtins, sys
_orig_input = builtins.input
def input(prompt=''):
    if prompt != '':
        sys.stdout.write(str(prompt) + '\\n')
    return _orig_input()
builtins.input = input
`;

const WORKER_SRC = `
importScripts('${PYODIDE_URL}pyodide.js');
const ready = loadPyodide({ indexURL: '${PYODIDE_URL}' }).then((py) => {
  py.globals.set('_sfc_src', ${JSON.stringify(INPUT_PATCH)});
  py.runPython("exec(compile(_sfc_src, '<sfc>', 'exec'), {})");
  return py;
});
ready.then(() => self.postMessage({ type: 'ready' }), (e) => self.postMessage({ type: 'fail', error: String(e) }));
self.onmessage = async (e) => {
  const { id, code, input, file } = e.data;
  const py = await ready;
  // Задача с файлом: ввод теста кладём в файл рядом с программой, stdin пустой.
  if (file) py.FS.writeFile(file, input + '\\n');
  const lines = input === '' || file ? [] : input.split('\\n');
  let i = 0;
  py.setStdin({ stdin: () => (i < lines.length ? lines[i++] : undefined) });
  let out = '';
  py.setStdout({ batched: (s) => { out += s + '\\n'; } });
  py.setStderr({ batched: () => {} });
  const scope = py.globals.get('dict')();
  try {
    py.runPython(code, { globals: scope });
    self.postMessage({ id, stdout: out, error: null });
  } catch (err) {
    self.postMessage({ id, stdout: out, error: String(err && err.message ? err.message : err) });
  } finally {
    scope.destroy();
    if (file) py.FS.unlink(file);
  }
};
`;

/** `fatal`: прогон оборван (таймаут, Python не загрузился), следующие тесты гонять незачем. */
export type RunResult = { stdout: string; error: string | null; fatal?: boolean };

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let loaded = false;
let seq = 0;

function boot(): Promise<void> {
  if (ready) return ready;
  const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
  const w = new Worker(url);
  URL.revokeObjectURL(url);
  worker = w;
  ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('load-timeout')), LOAD_TIMEOUT_MS);
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'ready') {
        loaded = true;
        resolve();
      } else if (e.data?.type === 'fail') reject(new Error(e.data.error));
      else return;
      clearTimeout(timer);
      w.removeEventListener('message', onMsg);
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error('worker-error'));
    });
  });
  ready.catch(() => reset());
  return ready;
}

function reset() {
  worker?.terminate();
  worker = null;
  ready = null;
  loaded = false;
}

/** Готов ли Python (чтобы честно сказать «загружаем» при первом запуске). */
export function pythonLoaded(): boolean {
  return loaded;
}

/**
 * Прогоняет `code` с `input` на stdin (строки через `\n`), а если задан `file`,
 * то `input` кладётся в этот файл (`input.txt` задач 8.1). Ошибка Python
 * возвращается текстом в `error`; превышение времени и сбой загрузки тоже
 * приходят ошибкой, исключений наружу нет.
 */
export async function runPython(code: string, input: string, file?: string): Promise<RunResult> {
  try {
    await boot();
  } catch {
    return {
      stdout: '',
      error: 'Не удалось загрузить Python. Проверьте интернет и попробуйте ещё раз.',
      fatal: true,
    };
  }
  const w = worker;
  if (!w) return { stdout: '', error: 'Не удалось загрузить Python.', fatal: true };
  const id = ++seq;
  return new Promise<RunResult>((resolve) => {
    const timer = setTimeout(() => {
      w.removeEventListener('message', onMsg);
      reset();
      resolve({
        stdout: '',
        error: `Программа работает дольше ${RUN_TIMEOUT_MS / 1000} с. Нет ли бесконечного цикла?`,
        fatal: true,
      });
    }, RUN_TIMEOUT_MS);
    const onMsg = (e: MessageEvent) => {
      if (e.data?.id !== id) return;
      clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      resolve({ stdout: e.data.stdout, error: e.data.error ? shortError(e.data.error) : null });
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ id, code, input, file });
  });
}

/**
 * Из полного трейсбека Pyodide оставляем суть: последнюю строку («NameError: …») и
 * номер строки в коде ученика (кадры `<exec>`), без внутренних кадров Pyodide.
 */
function shortError(trace: string): string {
  const lines = trace.trim().split('\n');
  const last = lines[lines.length - 1].trim();
  const frames = [...trace.matchAll(/File "<exec>", line (\d+)/g)];
  const line = frames.length ? frames[frames.length - 1][1] : null;
  return line ? `Строка ${line}: ${last}` : last;
}

/** Вывод сравниваем построчно без пробелов в конце строк и без пустых строк в конце. */
export function normalizeOutput(s: string): string {
  const lines = s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd());
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}
