'use client';

import { useEffect, useState } from 'react';

import { copyText } from '@/lib/clipboard';

import { highlightPython } from './pyHighlight';
import styles from './NumberScreen.module.css';

/**
 * Код решения: подсветка по схеме PyCharm и копирование в буфер. Кнопка стоит над
 * листингом, а не поверх него: поверх она перекрывала бы первую строку кода, а при
 * горизонтальной прокрутке ещё и ездила бы по нему.
 *
 * Живёт отдельным файлом, потому что листинг показывают два экрана: разбор работы
 * (NumberScreen) и карточка в «Избранном». Стили при этом общие, из
 * `NumberScreen.module.css`: блок решения всюду выглядит одинаково.
 */
export function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  // Возврат надписи «Скопировано» к исходной; таймер снимаем, чтобы не дёргать
  // состояние размонтированного блока (ответ можно закрыть сразу после клика).
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    setCopied(await copyText(code));
  };

  return (
    <div className={styles.codeWrap}>
      {/* Шапка окна: язык слева, копирование справа. Кнопка живёт в шапке, а не над
          листингом и не поверх него: поверх она перекрывала бы первую строку кода. */}
      <div className={styles.codeBar}>
        <span className={styles.codeLang}>python</span>
        <button
          type="button"
          className={`${styles.copyBtn}${copied ? ` ${styles.copyBtnOn}` : ''}`}
          aria-label={copied ? 'Код скопирован' : 'Скопировать код'}
          onClick={copy}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {/* Обе иконки нарисованы симметрично относительно центра viewBox (4…20 по
                обеим осям): раньше рисунок сидел выше центра, и над кнопкой оставалось
                меньше воздуха, чем под ней. */}
            {copied ? (
              <path d="M5 12.5l5 5L19 6.5" />
            ) : (
              <>
                <rect x="9" y="9" width="11" height="11" rx="2.5" />
                <path d="M15 9V6.5A2.5 2.5 0 0012.5 4h-6A2.5 2.5 0 004 6.5v6A2.5 2.5 0 006.5 15H9" />
              </>
            )}
          </svg>
        </button>
      </div>
      <pre className={styles.code}>{highlightPython(code)}</pre>
    </div>
  );
}
