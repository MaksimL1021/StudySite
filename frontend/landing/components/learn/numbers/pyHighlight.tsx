/**
 * Подсветка Python для блока «Решение»: гамма тёмной темы PyCharm, притемнённая
 * под белый фон, сами значения лежат классами `py*` в NumberScreen.module.css.
 * Разбор простой, регуляркой: код у нас короткий и заведомо валидный, полноценный
 * парсер и тем более внешняя библиотека сюда не нужны.
 */
import { Fragment, type ReactNode } from 'react';

import styles from './NumberScreen.module.css';

const KEYWORDS = new Set([
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'False',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'None',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'True',
  'try',
  'while',
  'with',
  'yield',
]);

const BUILTINS = new Set([
  'abs',
  'all',
  'any',
  'bin',
  'bool',
  'chr',
  'dict',
  'divmod',
  'enumerate',
  'filter',
  'float',
  'format',
  'frozenset',
  'hex',
  'input',
  'int',
  'len',
  'list',
  'map',
  'max',
  'min',
  'oct',
  'open',
  'ord',
  'pow',
  'print',
  'range',
  'repr',
  'reversed',
  'round',
  'set',
  'sorted',
  'str',
  'sum',
  'tuple',
  'type',
  'zip',
]);

/**
 * Порядок веток важен: комментарий и строка съедают всё внутри себя, иначе ключевое
 * слово внутри строки подсветилось бы как код.
 */
const TOKEN = new RegExp(
  [
    '(#[^\\n]*)', // комментарий
    '(\'\'\'[\\s\\S]*?\'\'\'|"""[\\s\\S]*?""")', // тройные кавычки
    '((?:[rbfuRBFU]{1,2})?\'(?:\\\\.|[^\'\\\\\\n])*\'|(?:[rbfuRBFU]{1,2})?"(?:\\\\.|[^"\\\\\\n])*")', // строка
    '(@[A-Za-z_]\\w*)', // декоратор
    '(\\b\\d+(?:\\.\\d+)?\\b)', // число
    '([A-Za-z_]\\w*)', // слово
  ].join('|'),
  'g',
);

export function highlightPython(code: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  // Предыдущее слово: по нему отличаем имя функции сразу после `def`.
  let prevWord = '';
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;

  while ((m = TOKEN.exec(code)) !== null) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [text, comment, triple, str, decorator, num, word] = m;

    let cls: string | undefined;
    if (comment) cls = styles.pyComment;
    else if (triple || str) cls = styles.pyStr;
    else if (decorator) cls = styles.pyDec;
    else if (num) cls = styles.pyNum;
    else if (word) {
      if (KEYWORDS.has(word)) cls = styles.pyKw;
      else if (prevWord === 'def') cls = styles.pyFn;
      else if (word === 'self') cls = styles.pySelf;
      else if (BUILTINS.has(word)) cls = styles.pyBuiltin;
      prevWord = word;
    }

    out.push(cls ? <span className={cls}>{text}</span> : text);
    last = m.index + text.length;
  }
  if (last < code.length) out.push(code.slice(last));

  return out.map((node, k) => <Fragment key={k}>{node}</Fragment>);
}
