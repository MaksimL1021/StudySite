import type { ReactNode } from 'react';

import styles from './pyHighlight.module.css';

/**
 * Подсветка Python-кода в цветах IDLE (схема «IDLE Classic»): ключевые слова
 * оранжевые, встроенные функции фиолетовые, строки зелёные, комментарии красные,
 * имя после def/class синее, остальное (имена, числа, операторы) чёрное.
 *
 * Свой мини-токенизатор вместо библиотеки: в курсе только простой учебный код,
 * а IDLE красит ровно эти пять категорий. Возвращает React-узлы (без
 * dangerouslySetInnerHTML), текст блока при этом не меняется, поэтому
 * «Скопировать» отдаёт исходный код как есть.
 */

const KEYWORDS = new Set(
  (
    'False None True and as assert async await break class continue def del elif else ' +
    'except finally for from global if import in is lambda nonlocal not or pass raise ' +
    'return try while with yield match case'
  ).split(' '),
);

const BUILTINS = new Set(
  (
    'abs all any ascii bin bool bytearray bytes callable chr classmethod compile complex ' +
    'delattr dict dir divmod enumerate eval exec filter float format frozenset getattr ' +
    'globals hasattr hash help hex id input int isinstance issubclass iter len list locals ' +
    'map max memoryview min next object oct open ord pow print property range repr ' +
    'reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip'
  ).split(' '),
);

// Порядок групп важен: комментарий и строка раньше имён, чтобы `#` и кавычки
// «съедали» всё до конца. Строки: тройные кавычки, затем обычные, с префиксами f/r/b.
const TOKEN =
  /(#[^\n]*)|((?:[rRbBfFuU]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|([A-Za-z_]\w*)|([\s\S])/g;

export function highlightPython(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let plain = '';
  let prevWord = '';
  const flush = () => {
    if (plain) out.push(plain);
    plain = '';
  };
  const push = (cls: string, text: string) => {
    flush();
    out.push(
      <span key={out.length} className={cls}>
        {text}
      </span>,
    );
  };

  for (const m of code.matchAll(TOKEN)) {
    const [tok, comment, string, word] = m;
    if (comment) push(styles.comment, comment);
    else if (string) push(styles.string, string);
    else if (word) {
      if (KEYWORDS.has(word)) push(styles.keyword, word);
      else if (prevWord === 'def' || prevWord === 'class') push(styles.definition, word);
      // Встроенную функцию IDLE красит только при вызове: `print(`, а не `list = ...`.
      else if (BUILTINS.has(word) && /^\s*\(/.test(code.slice((m.index ?? 0) + word.length)))
        push(styles.builtin, word);
      else plain += word;
      prevWord = word;
      continue;
    } else plain += tok;
    if (!/^\s+$/.test(tok)) prevWord = '';
  }
  flush();
  return out;
}
