/**
 * Формулы условий задач «в одну строку», без KaTeX.
 *
 * Математика в наших условиях предельно простая: переменная ($N$, $q_0$), степень
 * ($2^{24}$), число в системе счисления ($1100_2$), логическое выражение
 * ($F = x \wedge (y \rightarrow z)$) и множество ($\{a_0, \ldots\}$). KaTeX рисовал
 * всё это своим шрифтом в 1.21em, поэтому индексы и степени на фоне Inter выглядели
 * огромными и чужими. Хуже другое: у KaTeX каждая формула это inline-block с
 * `white-space: nowrap` и `width: min-content` — длинное выражение целиком не влезало
 * в строку и прыгало на следующую (задачи №2 и №15), а в узкой ячейке таблицы (№12)
 * индекс отрывался от своего числа и уезжал под него.
 *
 * Поэтому формулы рисуются обычным текстом нашим же шрифтом: `<var>` для латинских
 * переменных, `<sub>`/`<sup>` для индексов и степеней, юникод-символы для операторов.
 * Такая формула переносится по пробелам как обычный текст, а индекс никуда не
 * отрывается — между числом и `<sub>` нет места разрыва.
 *
 * Разбирается ровно то подмножество TeX, что реально встречается в выгрузке:
 * `_`, `^`, `{}`, `\text{}` и символы из SYMBOLS. Незнакомая команда выводится как
 * есть (`\foo`) — так её видно и можно поправить в источнике, а не молча потерять.
 */

import type { Element, ElementContent, Parent, Root } from 'hast';

/** Класс-обёртка формулы: стили лежат в globals.css. Только «Номера»: курс Python
 *  рисует формулы KaTeX'ом (см. MD_REHYPE в PythonScreen). */
export const TEX_CLASS = 'tex';

/** Команды TeX → готовый символ. Всё, что встречается в условиях задач. */
const SYMBOLS: Record<string, string> = {
  cdot: '·',
  times: '×',
  div: '÷',
  pm: '±',
  ldots: '…',
  dots: '…',
  rightarrow: '→',
  to: '→',
  leftarrow: '←',
  leftrightarrow: '↔',
  Rightarrow: '⇒',
  wedge: '∧',
  land: '∧',
  vee: '∨',
  lor: '∨',
  lnot: '¬',
  neg: '¬',
  equiv: '≡',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  in: '∈',
  infty: '∞',
  approx: '≈',
  // Пробелы-разделители: `\,` отбивает разряды числа (16\,777\,216), `\quad` разводит
  // формулу и условие («F(n) = n, \quad n \le 2»).
  ',': ' ',
  ';': ' ',
  ':': ' ',
  quad: ' ',
  qquad: '  ',
};

/** Знаки-префиксы: стоят вплотную к своему операнду. TeX съедает пробел после
 *  команды, и в выгрузке пишут `\lnot x`; без этого выходило «¬ x» с дырой. У
 *  бинарных знаков (∧, →) пробелы вокруг набраны в самом тексте и остаются. */
const PREFIX = new Set(['lnot', 'neg']);

/** Команды, после которых идёт группа прямого (не курсивного) текста. */
const UPRIGHT_GROUPS = new Set(['text', 'mathrm', 'operatorname']);

function text(value: string): ElementContent {
  return { type: 'text', value };
}

function el(tagName: string, children: ElementContent[]): Element {
  return { type: 'element', tagName, properties: {}, children };
}

/** Латинская буква в формуле — переменная, её принято писать курсивом. Цифры,
 *  кириллица и всё внутри `\text{}` остаются прямыми. */
const LATIN = /[A-Za-z]/;

interface Chunk {
  nodes: ElementContent[];
  next: number;
}

/**
 * Разбирает формулу с позиции `start` до конца строки или до закрывающей `}`
 * (`stopBrace`). `upright` выключает курсив переменных — так работает `\text{…}`.
 */
function parse(src: string, start: number, stopBrace: boolean, upright: boolean): Chunk {
  const nodes: ElementContent[] = [];
  let buffer = '';
  let i = start;

  const flush = () => {
    if (buffer) {
      nodes.push(text(buffer));
      buffer = '';
    }
  };

  while (i < src.length) {
    const ch = src[i];
    if (ch === '}' && stopBrace) {
      i += 1;
      break;
    }
    if (ch === '{') {
      const group = parse(src, i + 1, true, upright);
      flush();
      nodes.push(...group.nodes);
      i = group.next;
      continue;
    }
    if (ch === '_' || ch === '^') {
      const atom = readAtom(src, i + 1, upright);
      flush();
      // Индекс и степень идут отдельным элементом сразу за основанием: между ними
      // нет места переноса, поэтому «1100» и «2» строка уже не разорвёт.
      nodes.push(el(ch === '_' ? 'sub' : 'sup', atom.nodes));
      i = atom.next;
      continue;
    }
    if (ch === '\\') {
      const cmd = readCommand(src, i, upright);
      flush();
      nodes.push(...cmd.nodes);
      i = cmd.next;
      continue;
    }
    if (!upright && LATIN.test(ch)) {
      flush();
      nodes.push(el('var', [text(ch)]));
      i += 1;
      continue;
    }
    buffer += ch;
    i += 1;
  }
  flush();
  return { nodes, next: i };
}

/** Один «атом» после `_`/`^`: группа в скобках, команда или один символ. */
function readAtom(src: string, start: number, upright: boolean): Chunk {
  if (src[start] === '{') return parse(src, start + 1, true, upright);
  if (src[start] === '\\') return readCommand(src, start, upright);
  const ch = src[start] ?? '';
  if (!ch) return { nodes: [], next: start };
  const node = !upright && LATIN.test(ch) ? el('var', [text(ch)]) : text(ch);
  return { nodes: [node], next: start + 1 };
}

/** Команда с позиции обратного слэша: `\wedge`, `\text{…}`, экранированная `\{`. */
function readCommand(src: string, start: number, upright: boolean): Chunk {
  const match = /^\\([A-Za-z]+)/.exec(src.slice(start));
  if (!match) {
    // Экранированный символ: `\{`, `\}`, `\$`, `\%`, `\_`. Выводим его как есть.
    const ch = src[start + 1] ?? '';
    const symbol = SYMBOLS[ch];
    return { nodes: [text(symbol ?? ch)], next: start + 2 };
  }
  const name = match[1];
  let next = start + match[0].length;
  if (UPRIGHT_GROUPS.has(name)) {
    // Пробелы между командой и её группой TeX игнорирует.
    while (src[next] === ' ') next += 1;
    if (src[next] === '{') return parse(src, next + 1, true, true);
    return { nodes: [], next };
  }
  const symbol = SYMBOLS[name];
  if (symbol !== undefined) {
    if (PREFIX.has(name)) while (src[next] === ' ') next += 1;
    return { nodes: [text(symbol)], next };
  }
  // Команда, которой у нас нет: показываем как в источнике, чтобы её было видно
  // и можно было поправить текст задачи, а не гадать о пропавшем куске формулы.
  return { nodes: [text(match[0])], next };
}

/** Формула → готовые узлы разметки (без обёртки). */
export function texToNodes(src: string): ElementContent[] {
  return parse(src, 0, false, false).nodes;
}

/** Формула целиком: обёртка со своим классом, внутри — разобранные узлы. */
function texElement(src: string, display: boolean): Element {
  const node = el(display ? 'div' : 'span', texToNodes(src));
  node.properties = { className: display ? [TEX_CLASS, `${TEX_CLASS}-block`] : [TEX_CLASS] };
  return node;
}

function mathKind(node: ElementContent): 'inline' | 'display' | null {
  if (node.type !== 'element' || node.tagName !== 'code') return null;
  const raw = node.properties?.className;
  const names = Array.isArray(raw) ? raw.map(String) : [];
  if (names.includes('math-display')) return 'display';
  if (names.includes('math-inline')) return 'inline';
  return null;
}

/**
 * rehype-плагин вместо `rehype-katex`: заменяет узлы remark-math
 * (`<code class="language-math math-inline">`) на нашу разметку формулы.
 */
export function rehypeTexLite() {
  return (tree: Root): void => {
    const walk = (parent: Parent): void => {
      parent.children = parent.children.map((child) => {
        const kind = mathKind(child as ElementContent);
        if (kind) {
          const source = (child as Element).children
            .map((c) => (c.type === 'text' ? c.value : ''))
            .join('');
          return texElement(source, kind === 'display');
        }
        if (child.type === 'element') walk(child);
        return child;
      });
    };
    walk(tree);
  };
}
