/**
 * Собирает lib/python-quiz.ts из банка тестов scripts/python-quiz.md
 * (формат описан в шапке самого md: разделы `# <id подблока> …`, задачи `## Задача N`,
 * строка `**Тип:**`, варианты `- [ ]` / `- [x]`, у своего ответа `**Ответ:** \`…\``).
 *
 * Условие остаётся markdown и рендерится тем же PyMarkdown, что и параграф: код в
 * ```python становится карточкой «Код». Блок «Входные данные:» + ```text сборка
 * переводит в фейковый язык `pyin`, и он рисуется карточкой с ярлыком
 * «Входные данные» (см. CodeBlock в PythonScreen.tsx).
 *
 * Тип `код`: ученик пишет программу, её прогоняют на тестах (PyCodeTask.tsx). Тесты
 * идут после условия: строка `**Тест:**` (или `**Тест (пример):**`, такие показываются
 * в условии таблицей примеров), затем блок ```text со вводом и блок ```text с
 * ожидаемым выводом. Пустой ввод: пустой блок ```text.
 *
 * У задачи «код» перед тестами могут стоять строка `**Ввод из файла:** \`input.txt\``
 * (тогда ввод теста кладётся в этот файл, а не на stdin) и `**Заготовка:**` с блоком
 * ```python: с этого кода редактор стартует.
 *
 * Запуск:  node scripts/build-python-quiz.mjs && npx prettier --write lib/python-quiz.ts
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_FILE = join(ROOT, 'scripts', 'python-quiz.md');
const OUT_FILE = join(ROOT, 'lib', 'python-quiz.ts');

const KINDS = {
  'один ответ': 'single',
  'несколько ответов': 'multi',
  'свой ответ': 'input',
  код: 'code',
};

/** Тесты задачи «код»: пары блоков ```text (ввод, вывод) после строк `**Тест…:**`. */
function parseTests(id, text) {
  const tests = [];
  for (const part of text.split(/^\*\*Тест/m).slice(1)) {
    const example = /^\s*\(пример\)/.test(part);
    const blocks = [...part.matchAll(/```text\n([\s\S]*?)```/g)].map((m) =>
      m[1].replace(/\n$/, ''),
    );
    if (blocks.length !== 2) throw new Error(`${id}: у теста должно быть два блока text`);
    tests.push({ input: blocks[0], output: blocks[1], example });
  }
  if (!tests.length) throw new Error(`${id}: у задачи «код» нет тестов`);
  return tests;
}

/** Разбирает одну задачу (текст после строки `## Задача N`). */
function parseTask(id, raw) {
  const lines = raw.split('\n');
  const typeIdx = lines.findIndex((l) => l.startsWith('**Тип:**'));
  if (typeIdx < 0) throw new Error(`${id}: нет строки **Тип:**`);
  const kind = KINDS[lines[typeIdx].replace('**Тип:**', '').trim()];
  if (!kind) throw new Error(`${id}: неизвестный тип «${lines[typeIdx]}»`);

  const rest = lines.slice(typeIdx + 1);

  if (kind === 'code') {
    const testIdx = rest.findIndex((l) => l.startsWith('**Тест'));
    if (testIdx < 0) throw new Error(`${id}: нет тестов`);
    let head = rest.slice(0, testIdx).join('\n');
    const task = { id, kind };
    const file = head.match(/^\*\*Ввод из файла:\*\* `([^`]+)`\n/m);
    if (file) {
      task.inputFile = file[1];
      head = head.replace(file[0], '');
    }
    const starter = head.match(/^\*\*Заготовка:\*\*\s*\n```python\n([\s\S]*?)\n```/m);
    if (starter) {
      task.starter = starter[1];
      head = head.replace(starter[0], '');
    }
    task.prompt = head.trim();
    task.tests = parseTests(id, rest.slice(testIdx).join('\n'));
    return task;
  }
  const optStart = rest.findIndex((l) => /^- \[[ x]\] /.test(l));
  const ansIdx = rest.findIndex((l) => l.startsWith('**Ответ:**'));
  const promptEnd = kind === 'input' ? ansIdx : optStart;
  if (promptEnd < 0) throw new Error(`${id}: нет ${kind === 'input' ? 'ответа' : 'вариантов'}`);

  const prompt = rest
    .slice(0, promptEnd)
    .join('\n')
    .replace(/Входные данные:\s*\n+```text\n/g, '```pyin\n')
    .trim();

  const task = { id, kind, prompt };

  if (kind === 'input') {
    const m = rest[ansIdx].match(/`([^`]*)`/);
    if (!m) throw new Error(`${id}: ответ должен быть в бэктиках`);
    task.answer = m[1];
    return task;
  }

  // Вариант: строка `- [x] текст`, продолжение (код под вариантом) с отступом 2 пробела.
  const options = [];
  for (const line of rest.slice(optStart)) {
    const m = line.match(/^- \[([ x])\] (.*)$/);
    if (m) options.push({ text: [m[2]], correct: m[1] === 'x' });
    else if (options.length) options[options.length - 1].text.push(line.replace(/^ {2}/, ''));
  }
  task.options = options.map((o) => ({ text: o.text.join('\n').trim(), correct: o.correct }));
  const right = task.options.filter((o) => o.correct).length;
  if (right === 0) throw new Error(`${id}: нет правильного варианта`);
  if (kind === 'single' && right !== 1)
    throw new Error(`${id}: у «один ответ» правильных ${right}`);
  return task;
}

const md = readFileSync(SRC_FILE, 'utf8');
const quiz = {};
for (const section of md.split(/^# (?=\d+\.\d+ )/m).slice(1)) {
  const subId = section.match(/^(\d+\.\d+)/)[1];
  quiz[subId] = section
    .split(/^## Задача (?=\d+)/m)
    .slice(1)
    .map((t) => {
      const num = t.match(/^\d+/)[0];
      // Разделитель `---` между разделами в задачу не попадает.
      return parseTask(`${subId}-${num}`, t.slice(num.length).replace(/\n---\s*$/, ''));
    });
}

const header = `/**
 * Тестовые задачи к параграфам курса «Python с нуля»: блок «Задачи» в конце
 * параграфа на /learn/[courseId]/python (PyQuiz.tsx) и счётчик «задачи n/k» под
 * подглавой в «Содержании».
 *
 * Файл СГЕНЕРИРОВАН скриптом scripts/build-python-quiz.mjs из банка
 * scripts/python-quiz.md — руками не редактировать, править md и пересобирать.
 * Пока это заглушка до базы: задачи живут в коде, решённые не сохраняются.
 *
 * Ключ — id подблока из \`python-course.ts\`. Тип задачи: \`single\` (один правильный
 * вариант), \`multi\` (правильных может быть несколько), \`input\` (ответ вписывается,
 * сравнивается с \`answer\`), \`code\` (ученик пишет программу, она прогоняется на
 * \`tests\` в браузере). \`prompt\` и тексты вариантов — markdown. У «код» бывают
 * \`starter\` (заготовка в редакторе) и \`inputFile\` (ввод теста кладётся в этот файл).
 */

export type PyQuizOption = { text: string; correct: boolean };

/** Тест задачи «код»: ввод на stdin и ожидаемый вывод; \`example\` показывается в условии. */
export type PyQuizTest = { input: string; output: string; example: boolean };

export type PyQuizTask = {
  /** Стабильный id вида «2.1-3» (подблок-номер задачи). */
  id: string;
  kind: 'single' | 'multi' | 'input' | 'code';
  prompt: string;
  options?: PyQuizOption[];
  answer?: string;
  tests?: PyQuizTest[];
  starter?: string;
  inputFile?: string;
};

export const PYTHON_QUIZ: Record<string, PyQuizTask[]> = `;

writeFileSync(OUT_FILE, header + JSON.stringify(quiz, null, 2) + ';\n', 'utf8');
const total = Object.values(quiz).reduce((n, ts) => n + ts.length, 0);
console.log(`Wrote ${OUT_FILE} (${total} tasks in ${Object.keys(quiz).join(', ')})`);
