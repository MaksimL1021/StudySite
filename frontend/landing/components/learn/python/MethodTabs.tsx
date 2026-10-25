'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import styles from './MethodTabs.module.css';
import { highlightPython } from './pyHighlight';

export type PyMethod = { name: string; text: string; code: string; out: string };

/**
 * Справочник методов параграфа (строки, списки, кортежи, множества, словари):
 * вместо ленты «заголовок → текст → код → вывод» одна панель и столбец вкладок
 * справа. Активная вкладка сливается с панелью, уходящая гаснет медленно, строки
 * панели въезжают «лесенкой». Переключение кликом и стрелками (roving tabindex).
 *
 * Данные приходят из блока `@методы … @конец` черновика (см.
 * scripts/build-python-content.mjs): там он превращается в код-блок `pymethods`
 * с JSON, а PyMarkdown отдаёт его сюда. Текст метода — markdown, его рисует
 * `renderText` (тот же PyMarkdown), чтобы инлайн-код выглядел как в параграфе.
 */
export function MethodTabs({
  items,
  renderText,
}: {
  items: PyMethod[];
  renderText: (md: string) => ReactNode;
}) {
  const [active, setActive] = useState(0);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const tabId = (i: number) => `${baseId}-tab-${i}`;
  const panelId = `${baseId}-panel`;
  const item = items[active];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
    };
    let next: number | null = null;
    if (e.key in step) next = (active + step[e.key] + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabsRef.current[next]?.focus();
  };

  return (
    <div className={styles.root}>
      <div className={styles.methods}>
        <div className={styles.panel} role="tabpanel" id={panelId} aria-labelledby={tabId(active)}>
          {/* key: смена метода перемонтирует слайд, и «лесенка» проигрывается заново */}
          <div className={styles.slide} key={active}>
            <div className={styles.sig}>{item.name}</div>
            <div className={styles.row}>
              <span className={styles.label}>Описание</span>
              <div className={styles.text}>{renderText(item.text)}</div>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Код</span>
              <pre className={styles.pre}>
                <code>{highlightPython(item.code)}</code>
              </pre>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Вывод</span>
              <pre className={`${styles.pre} ${styles.out}`}>
                <code>{item.out}</code>
              </pre>
            </div>
          </div>
        </div>

        <div
          className={styles.tabs}
          role="tablist"
          aria-orientation="vertical"
          aria-label="Методы и операции"
          onKeyDown={onKeyDown}
        >
          {items.map((it, i) => (
            <button
              key={it.name}
              ref={(el) => {
                tabsRef.current[i] = el;
              }}
              type="button"
              role="tab"
              id={tabId(i)}
              aria-selected={i === active}
              aria-controls={panelId}
              tabIndex={i === active ? 0 : -1}
              className={styles.tab}
              onClick={() => setActive(i)}
            >
              {it.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
