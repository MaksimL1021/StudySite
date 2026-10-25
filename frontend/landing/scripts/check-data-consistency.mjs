/**
 * Проверка согласованности данных, которые связаны только по названию строки и
 * поэтому ломаются молча: маршрут «Плана» (`PY_SUBBLOCKS` в lib/plan-data.ts)
 * ссылается на подблоки курса «Python с нуля» (lib/python-course.ts) по заголовку.
 *
 * Когда курс перелили из рукописи (PR #152), 13 заголовков перестали совпадать:
 * `pyCourseId` бросал исключение, React ронял дерево, страницы курса уходили в
 * «Application error». Типы такое не ловят (обе стороны — просто string), сборка
 * тоже. Ловит только эта сверка, поэтому она гоняется в CI.
 *
 *   node scripts/check-data-consistency.mjs
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

/** Строковые литералы внутри куска кода. */
const literals = (src) => [...src.matchAll(/'([^'\\]*)'/g)].map((m) => m[1]);

/** Кусок исходника от объявления до закрывающей строки `};` в начале строки. */
function section(src, declaration, file) {
  const re = new RegExp(`${declaration}[\\s\\S]*?^\\};`, 'm');
  const found = re.exec(src);
  if (!found) {
    // Парсер не должен «успешно» пропускать проверку, если исходник переписали.
    throw new Error(`check-data-consistency: не нашёл «${declaration}» в ${file} — поправь скрипт`);
  }
  return found[0];
}

const course = read('lib/python-course.ts');
const plan = read('lib/plan-data.ts');

// Заголовки подблоков курса лежат в items: [...] каждой главы OUTLINE.
const available = new Set(
  [...course.matchAll(/items:\s*\[([\s\S]*?)\]/g)].flatMap((m) => literals(m[1])),
);
if (available.size === 0) {
  throw new Error('check-data-consistency: не разобрал подблоки python-course.ts — поправь скрипт');
}

// Ключи PY_SUBBLOCKS — это номера («10», «19-21»), их отбрасываем: сверяем заголовки.
const referenced = literals(section(plan, 'const PY_SUBBLOCKS_RAW', 'lib/plan-data.ts')).filter(
  (s) => !/^[\d-]+$/.test(s),
);

const missing = referenced.filter((t) => !available.has(t));
const unused = [...available].filter((t) => !referenced.includes(t));

for (const t of unused) {
  console.warn(`предупреждение: подблок «${t}» есть в курсе, но не привязан ни к одному номеру`);
}

if (missing.length > 0) {
  console.error(
    `\nОшибка: маршрут ссылается на ${missing.length} подблок(ов), которых нет в курсе «Python с нуля»:`,
  );
  for (const t of missing) console.error(`  ✗ ${t}`);
  console.error('\nПоправь PY_SUBBLOCKS_RAW в lib/plan-data.ts под актуальные названия.');
  process.exit(1);
}

console.log(
  `OK: ${referenced.length} ссылок маршрута сходятся с курсом (${available.size} подблоков).`,
);
