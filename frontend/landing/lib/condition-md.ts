/**
 * Подготовка текста условия к разметке.
 *
 * Условия приезжают расшифровкой скриншотов (`app.import_bodies`): это обычный
 * текст, где каждая строка — законченный абзац, плюс редкие markdown-вставки
 * (таблицы, `*курсив*`, формулы в `$…$`, код в тройных бэктиках). Markdown такой
 * текст понимает не так, как его набирали, и из-за этого ломались три вещи:
 *
 * 1. Одиночный перенос строки для markdown это пробел, поэтому всё условие
 *    склеивалось в один кирпич текста.
 * 2. Строка после списка «1) … 2) …» по правилам markdown продолжает ПОСЛЕДНИЙ
 *    пункт, и весь остаток задачи уезжал внутрь него с отступом (№18, №25).
 * 3. Звёздочка маски (`123*4?5`, `4*5*6` в №25) — парный знак курсива: markdown
 *    съедал её вместе с парой, а в №25 звёздочка это половина условия.
 *
 * Поэтому перед разметкой текст приводится к явным блокам: каждая строка — свой
 * абзац (кроме тех, что продолжают предложение), список и таблица остаются целыми
 * блоками, звёздочки масок экранируются. Плюс заодно двухколоночная таблица кодов
 * (№4) складывается в четыре колонки, иначе она тянется на пол-экрана вниз.
 */

/** Начало строки таблицы markdown. */
const TABLE_LINE = /^\s{0,3}\|/;
/** Открывающая/закрывающая строка блока кода. */
const FENCE = /^\s{0,3}```/;
/** Маркер пункта списка — ровно то, что считает списком сам markdown. */
const LIST_ITEM = /^\s{0,3}(?:[-*+]\s+|\d{1,9}[.)]\s+)/;
/** Строка заканчивает мысль: после такой начинается новый абзац. */
const SENTENCE_END = /[.:;!?»)\]]$/;

/**
 * Строка `next` продолжает предложение строки `prev`? Расшифровка иногда рвёт
 * предложение посередине («…пар символов вида» / «согласная + гласная»), и делать
 * из половинок два абзаца было бы хуже, чем склеить их обратно.
 */
function continuesSentence(prev: string, next: string): boolean {
  if (SENTENCE_END.test(prev)) return false;
  if (LIST_ITEM.test(next)) return false;
  const first = next[0] ?? '';
  return first === first.toLowerCase() && first !== first.toUpperCase();
}

/** Ячейки строки markdown-таблицы (без крайних разделителей). */
function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
}

function row(values: string[]): string {
  return `| ${values.join(' | ')} |`;
}

/**
 * Двухколоночная таблица «буква → код» (№4) в две пары колонок: вторая половина
 * строк встаёт справа от первой. Восемь кодовых слов занимали восемь строк и
 * тянули карточку задачи вниз; теперь это четыре строки и шапка.
 */
function reflowPairs(lines: string[]): string[] {
  const head = cells(lines[0]);
  const body = lines.slice(2).map(cells);
  if (head.length !== 2 || body.length < 6) return lines;
  const half = Math.ceil(body.length / 2);
  const left = body.slice(0, half);
  const right = body.slice(half);
  const out = [row([...head, ...head]), row(['---', '---', '---', '---'])];
  for (let i = 0; i < half; i++) {
    const l = left[i] ?? ['', ''];
    const r = right[i] ?? ['', ''];
    out.push(row([l[0] ?? '', l[1] ?? '', r[0] ?? '', r[1] ?? '']));
  }
  return out;
}

/**
 * Экранирует звёздочки маски: `*` рядом с цифрой, `?` или кавычкой — это знак
 * условия, а не курсив. Звёздочки настоящего курсива (`*Примечание.*`) стоят
 * вплотную к буквам и остаются как есть.
 */
const MASK_NEIGHBOUR = /[0-9?«»]/;
function escapeMaskStars(line: string): string {
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch !== '*') {
      out += ch;
      continue;
    }
    const before = line[i - 1] ?? '';
    const after = line[i + 1] ?? '';
    out += MASK_NEIGHBOUR.test(before) || MASK_NEIGHBOUR.test(after) ? '\\*' : '*';
  }
  return out;
}

/** Куски строки вне формул (`$…$`) и инлайн-кода (`` `…` ``) — только их правим. */
function escapeOutsideCode(line: string): string {
  return line
    .split(/(\$[^$]*\$|`[^`]*`)/)
    .map((part, i) => (i % 2 === 1 ? part : escapeMaskStars(part)))
    .join('');
}

/**
 * Текст условия → markdown, который разметится так, как его набирали: абзац на
 * строку, списки и таблицы целыми блоками.
 */
export function prepareCondition(md: string): string {
  const lines = md.split('\n');
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (FENCE.test(line)) {
      // Блок кода отдаём как есть: внутри него markdown ничего не разбирает.
      const start = i;
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i])) i += 1;
      if (i < lines.length) i += 1;
      blocks.push(lines.slice(start, i).join('\n'));
      continue;
    }
    if (TABLE_LINE.test(line)) {
      const start = i;
      while (i < lines.length && TABLE_LINE.test(lines[i])) i += 1;
      const table = lines.slice(start, i);
      blocks.push((table.length >= 3 ? reflowPairs(table) : table).join('\n'));
      continue;
    }
    if (LIST_ITEM.test(line)) {
      // Список — один блок: пустая строка между пунктами сделала бы его
      // «разреженным» (каждый пункт в <p>), а пустая строка ПОСЛЕ него как раз и
      // отцепляет от последнего пункта остаток условия.
      const items: string[] = [];
      let prev = '';
      while (i < lines.length && lines[i].trim()) {
        const current = lines[i].trim();
        if (items.length && !LIST_ITEM.test(current)) {
          if (!continuesSentence(prev, current)) break;
          items[items.length - 1] += ` ${escapeOutsideCode(current)}`;
        } else {
          items.push(escapeOutsideCode(current));
        }
        prev = current;
        i += 1;
      }
      blocks.push(items.join('\n'));
      continue;
    }
    let prev = line.trim();
    const paragraph = [escapeOutsideCode(prev)];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || TABLE_LINE.test(next) || FENCE.test(next)) break;
      if (!continuesSentence(prev, next)) break;
      paragraph.push(escapeOutsideCode(next));
      prev = next;
      i += 1;
    }
    blocks.push(paragraph.join(' '));
  }

  return blocks.join('\n\n');
}
