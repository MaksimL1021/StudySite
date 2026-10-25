/**
 * Собирает lib/python-content.ts из markdown-черновиков в scripts/python-content-src/<id>.md
 * (id — id подблока из lib/python-course.ts, «Питон 2.pdf», 163 стр., перелито построчно).
 *
 * Черновик пишет обычным markdown: инлайн-код `бэктиками`, код-примеры — БЕЗ бэктиков,
 * 4-пробельным отступом (как в этом файле). Экранирование под TS-строку берёт на себя
 * JSON.stringify, поэтому в самом markdown можно писать что угодно, вплоть до бэктиков
 * и кавычек, руками ничего не экранировать.
 *
 * Формат черновика (фронтматтер до строки "---" необязателен):
 *   dek: Короткая фраза-подзаголовок
 *   keyQuestions:
 *   - Вопрос один?
 *   - Вопрос два?
 *   ---
 *   Тело параграфа обычным markdown, ## заголовки, списки, код 4 пробелами.
 *
 * Инструкция «под свою ОС» (пока только 1.3): строки `@os windows` и `@os mac`
 * делят тело на общую часть (до первой метки, показывается над кнопками выбора ОС)
 * и два варианта. Сборка кладёт их в `osVariants`, страница показывает выбранный.
 *
 * Запуск:  node scripts/build-python-content.mjs && npx prettier --write lib/python-content.ts
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(ROOT, 'scripts', 'python-content-src');
const OUT_FILE = join(ROOT, 'lib', 'python-content.ts');

/**
 * Переводит 4-пробельные код-блоки черновика в тройные бэктики с фейковым языком.
 * Нужно затем, чтобы на рендере (PyMarkdown в PythonScreen.tsx) блочный <code>
 * надёжно отличался от инлайн-кода по одному признаку — className (есть язык —
 * блок, нет — инлайн). На эвристику «есть перенос строки» не полагаемся: однострочные
 * код-блоки вроде `variable = 5` её ломают.
 *
 * Язык блока задаёт его «сущность» на рендере (одинаково оформленные ярлыки
 * «Код» / «Вывод», см. CodeBlock в PythonScreen.tsx):
 *  - по умолчанию 4-пробельный блок — это КОД → `pytxt` (ярлык «Код»);
 *  - маркер `@вывод` перед блоком → это ВЫВОД программы → `pyout` (ярлык «Вывод»);
 *  - маркер `@схема` перед блоком → фрейм БЕЗ ярлыка → `pyplain` (для псевдокода /
 *    синтаксических шаблонов вроде `def имя_функции(аргументы)`, это не настоящий
 *    запускаемый код, подпись сверху не нужна).
 * Маркер стоит на своей строке (допускается пустая строка между ним и блоком) и в
 * тело не попадает. Третья смысловая сущность — ПОЯСНЕНИЕ — это обычный
 * markdown-blockquote (`> …`), код тут не трогается (см. blockquote в PyMarkdown).
 */
function indentedToFenced(md) {
  const lines = md.split('\n');
  const out = [];
  let i = 0;
  let pendingLang = null; // язык, назначенный маркером следующему код-блоку
  while (i < lines.length) {
    if (lines[i].trim() === '@вывод') {
      pendingLang = 'pyout';
      i++; // строку-маркер в вывод не кладём
      continue;
    }
    if (lines[i].trim() === '@схема') {
      pendingLang = 'pyplain';
      i++;
      continue;
    }
    if (lines[i].startsWith('    ') && lines[i].trim() !== '') {
      const block = [];
      // Собираем код-блок. Пустые строки ВНУТРИ блока (смысловые отступы автора:
      // определил функцию → пропустил строку → пишет вызов) не разрывают карточку,
      // если дальше снова идёт отступленный код; завершают блок только пустые
      // строки, за которыми код не продолжается, или любая неотступленная строка.
      while (i < lines.length) {
        if (lines[i].startsWith('    ') && lines[i].trim() !== '') {
          block.push(lines[i].slice(4));
          i++;
        } else if (lines[i].trim() === '') {
          let j = i;
          while (j < lines.length && lines[j].trim() === '') j++;
          if (j < lines.length && lines[j].startsWith('    ') && lines[j].trim() !== '') {
            for (let k = i; k < j; k++) block.push('');
            i = j;
          } else break;
        } else break;
      }
      out.push('```' + (pendingLang || 'pytxt'), ...block, '```');
      pendingLang = null;
    } else {
      // Пустая строка между маркером и блоком сохраняет маркер; любая непустая
      // строка означает, что код-блок за маркером не последовал — маркер сбрасываем.
      if (lines[i].trim() !== '') pendingLang = null;
      out.push(lines[i]);
      i++;
    }
  }
  return out.join('\n');
}

/**
 * Справочник методов (вкладки на странице, см. MethodTabs.tsx): область черновика
 * между строками `@методы` и `@конец`. Внутри каждый метод начинается с `### имя`,
 * дальше обычный текст, затем код 4 пробелами и после маркера `@вывод` вывод:
 *
 *   @методы
 *   ### str.upper()
 *   Возвращает копию строки в верхнем регистре.
 *
 *       print("hi".upper())
 *
 *   @вывод
 *
 *       HI
 *   @конец
 *
 * Область заменяется код-блоком с фейковым языком `pymethods`, в теле которого
 * JSON `[{ name, text, code, out }]` одной строкой. Отступленных строк в нём нет,
 * поэтому indentedToFenced его не трогает.
 */
function extractMethods(md) {
  return md.replace(/^@методы[ \t]*\n([\s\S]*?)^@конец[ \t]*$/gm, (_, region) => {
    const items = region
      .split(/^### /m)
      .slice(1)
      .map((chunk) => {
        const lines = chunk.split('\n');
        const name = lines.shift().trim();
        const text = [];
        const code = [];
        const out = [];
        let target = text;
        let inBlock = false;
        for (const line of lines) {
          if (line.trim() === '@вывод') {
            target = out;
            inBlock = false;
            continue;
          }
          const indented = line.startsWith('    ') && line.trim() !== '';
          if (indented) {
            if (target === text) target = code;
            inBlock = true;
            target.push(line.slice(4));
          } else if (line.trim() === '') {
            if (inBlock) target.push('');
            else if (target === text) text.push('');
          } else if (target === text) {
            text.push(line);
          } else {
            throw new Error(`@методы «${name}»: текст после кода, перенеси его выше кода`);
          }
        }
        const tidy = (arr) => arr.join('\n').trim();
        const item = { name, text: tidy(text), code: tidy(code), out: tidy(out) };
        if (!item.text || !item.code || !item.out) {
          throw new Error(`@методы «${name}»: нужны текст, код и вывод`);
        }
        return item;
      });
    if (!items.length) throw new Error('@методы: внутри нет ни одного «### имя»');
    return '```pymethods\n' + JSON.stringify(items) + '\n```\n';
  });
}

function parseFile(raw) {
  const sepMatch = raw.match(/\n---\n/);
  let frontmatter = '';
  let body = raw;
  if (sepMatch) {
    frontmatter = raw.slice(0, sepMatch.index);
    body = raw.slice(sepMatch.index + sepMatch[0].length);
  }
  // Секции «под ОС»: `@os windows` / `@os mac` на отдельной строке.
  const parts = body.split(/^@os (windows|mac)\s*$/m);
  const tidy = (md) =>
    indentedToFenced(extractMethods(md.replace(/^\s+/, '').replace(/\s+$/, '') + '\n'));
  const entry = { body: tidy(parts[0]) };
  if (parts.length > 1) {
    const variants = {};
    for (let k = 1; k < parts.length; k += 2) variants[parts[k]] = tidy(parts[k + 1]);
    if (!variants.windows || !variants.mac) throw new Error('@os: нужны обе секции, windows и mac');
    entry.osVariants = { windows: variants.windows, mac: variants.mac };
  }

  const dekMatch = frontmatter.match(/^dek:\s*(.+)$/m);
  if (dekMatch) entry.dek = dekMatch[1].trim();

  const kqIdx = frontmatter.indexOf('keyQuestions:');
  if (kqIdx !== -1) {
    const after = frontmatter.slice(kqIdx + 'keyQuestions:'.length);
    const items = [...after.matchAll(/^- (.+)$/gm)].map((m) => m[1].trim());
    if (items.length) entry.keyQuestions = items;
  }

  return entry;
}

const files = readdirSync(SRC_DIR).filter((f) => f.endsWith('.md'));
const content = {};
for (const f of files) {
  const id = f.replace(/\.md$/, '');
  const raw = readFileSync(join(SRC_DIR, f), 'utf8');
  content[id] = parseFile(raw);
}

// Порядок ключей: числовая сортировка блок.подблок (не лексикографическая — на
// будущее, если у главы когда-нибудь будет 10+ подблоков).
const orderedKeys = Object.keys(content).sort((a, b) => {
  const [a1, a2] = a.split('.').map(Number);
  const [b1, b2] = b.split('.').map(Number);
  return a1 - b1 || a2 - b2;
});
const ordered = {};
for (const k of orderedKeys) ordered[k] = content[k];

const header = `/**
 * Тексты параграфов курса «Python с нуля» для страницы /learn/[courseId]/python.
 * Перелито из авторской рукописи («Питон 2.pdf», 163 стр.) с минимальной правкой:
 * убраны артефакты извлечения текста из PDF (гартер с номерами строк перед
 * код-блоками, слова, разорванные переносом), убраны рабочие пометки автора,
 * которых в рукописи несколько и которые не являются текстом для ученика (например,
 * ремарка о черновом порядке параграфов 2.1/2.2 перед самим параграфом 2.1). Само
 * содержание и пунктуация, включая тире, оставлены как в рукописи: по просьбе автора
 * здесь no-em-dash правило сайта НЕ применяется.
 *
 * Файл СГЕНЕРИРОВАН скриптом scripts/build-python-content.mjs из черновиков
 * scripts/python-content-src/<id>.md — руками этот файл не редактировать, править
 * markdown-исходник и пересобирать (см. команду запуска в шапке скрипта).
 *
 * Ключ объекта — id подблока из \`python-course.ts\` (совпадает с номером параграфа
 * в рукописи). Раздел (глава) 3 в рукописи отсутствует целиком, глава 9 обрывается
 * на 9.1: контента для них тут нет, потому что его нет в источнике.
 *
 * body — Markdown (тот же стек, что у условий задач: react-markdown + remark-gfm,
 * см. \`PyMarkdown\` в PythonScreen.tsx). Инлайн-код через \`бэктики\`, код-примеры —
 * тройными бэктиками с фейковым языком \`pytxt\` (собраны из 4-пробельных блоков в
 * markdown-черновиках сборкой, см. scripts/build-python-content.mjs — так код-блок
 * и инлайн-код на рендере различаются по className, а не по эвристике).
 */

export type PyArticle = {
  /** Короткий подзаголовок-«дек» под заголовком темы. Есть не у всех параграфов
   *  (в рукописи он идёт только у части параграфов главы 7). */
  dek?: string;
  /** «Ключевые вопросы параграфа» — в рукописи есть не у всех тем; где есть,
   *  вынесены отдельным полем (не выдумано, из источника), рендерятся врезкой. */
  keyQuestions?: string[];
  /** Markdown тела статьи. */
  body: string;
  /** Инструкция под ОС: если есть, под body выводятся кнопки выбора ОС, а под
   *  ними markdown выбранного варианта (секции \`@os windows\` / \`@os mac\`). */
  osVariants?: { windows: string; mac: string };
};

export const PYTHON_CONTENT: Record<string, PyArticle> = `;

const out = header + JSON.stringify(ordered, null, 2) + ';\n';
writeFileSync(OUT_FILE, out, 'utf8');
console.log(`Wrote ${OUT_FILE} (${orderedKeys.length} sections: ${orderedKeys.join(', ')})`);
