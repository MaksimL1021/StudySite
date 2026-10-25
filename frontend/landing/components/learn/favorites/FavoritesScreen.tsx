'use client';

import { useEffect, useMemo, useState } from 'react';

import { useFavoriteTasks } from '@/lib/favorites';
import { getCard } from '@/lib/numbers-data';

import { FavoriteTaskCard } from './FavoriteTaskCard';
import styles from './FavoritesScreen.module.css';

/** «19-21» → 19 для сортировки вкладок по номеру. */
const numOf = (number: string) => parseInt(number, 10) || 0;

/** Подпись во вкладке: только ведущее число со значком номера. Вкладка узкая, и
 *  «№19–21» в неё не влезает: показываем «№19», а полное название номера уходит в
 *  aria-label и подсказку, чтобы диапазон не потерялся. */
const shortLabel = (cardId: string, full: string) => {
  const n = numOf(cardId);
  return n ? `№${n}` : full;
};

/**
 * Раздел «Избранное» (Confluence «Под ключ · Раздел „Избранное"»). Сквозная витрина
 * отмеченных звёздочкой задач: те же карточки, что в разборе работы, но с полным
 * путём вместо бейджа (`№17 / Классная работа / Тема / Задача 3`). Фильтр
 * `Все · №5 · №13 …` стоит над карточками светлым сегмент-контролом, карточки идут
 * на всю ширину `.container`, как в номерах. Набор номеров динамический
 * (номер появляется с первой отметкой, исчезает с последней). Открытая вкладка
 * запоминается (localStorage) — критично из-за прыжков к видео. Снятие звезды тут
 * же убирает карточку; таймкод уводит в исходный блок.
 */
export function FavoritesScreen({ courseId }: { courseId: string }) {
  const { items, ready, remove } = useFavoriteTasks(courseId);
  const tabKey = `sfc:fav:${courseId}:tab`;
  // Запомненную вкладку читаем сразу при первом рендере, а не эффектом после него:
  // иначе первый кадр всегда «Все», и при заходе на вкладку номера список успевал
  // показать все карточки, а потом схлопнуться до одной. Экран клиентский (его
  // монтирует LearnGate уже в браузере), так что расхождения с сервером нет.
  const [tab, setTab] = useState<string>(() => {
    // 'all' | номер
    try {
      return localStorage.getItem(tabKey) ?? 'all';
    } catch {
      return 'all';
    }
  });

  const pick = (t: string) => {
    setTab(t);
    try {
      localStorage.setItem(tabKey, t);
    } catch {
      /* ignore */
    }
  };

  // Номера, где есть отметки — по возрастанию номера.
  const numbers = useMemo(() => {
    const byId = new Map<string, string>();
    for (const it of items) byId.set(it.number, getCard(it.number)?.label ?? `№${it.number}`);
    return [...byId.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => numOf(a.id) - numOf(b.id));
  }, [items]);

  // Вкладка номера опустела (сняли последнюю звезду) или осталась в localStorage от
  // прошлых отметок → показываем «Все». Поправку считаем ВО ВРЕМЯ рендера, а не
  // эффектом после него: эффект срабатывает уже после отрисовки, и экран успевал
  // мигнуть «Нет избранных задач», прежде чем переключиться на непустую вкладку.
  const tabMissing = ready && tab !== 'all' && !items.some((i) => i.number === tab);
  const activeTab = tabMissing ? 'all' : tab;

  // Сам сброс (и запись в localStorage) остаётся эффектом: на рендере состояние не
  // меняют. На экран это уже не влияет — он рисуется по activeTab.
  useEffect(() => {
    if (!tabMissing) return;
    setTab('all');
    try {
      localStorage.setItem(tabKey, 'all');
    } catch {
      /* ignore */
    }
  }, [tabMissing, tabKey]);

  const shown = activeTab === 'all' ? items : items.filter((i) => i.number === activeTab);

  const empty = !ready || shown.length === 0;

  return (
    <div className={`container ${styles.page}${empty ? ` ${styles.pageEmpty}` : ''}`}>
      {/* Заголовка на экране нет: раздел и так назван в шапке курса. Для скринридера
          и структуры документа он остаётся, скрытый визуально. */}
      <h1 className={styles.srOnly}>Избранное</h1>

      {/* Сегмент-контрол по номерам над карточками. Пока отметок нет, фильтровать
          нечего, и полоса с одним «Все» не рисуется. */}
      {ready && items.length > 0 && (
        <div className={styles.bar}>
          <div className={styles.tabs} role="tablist" aria-label="Избранное по номерам">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={`${styles.tab}${activeTab === 'all' ? ` ${styles.tabOn}` : ''}`}
              onClick={() => pick('all')}
            >
              Все
            </button>
            {numbers.map((n) => (
              <button
                key={n.id}
                type="button"
                role="tab"
                aria-selected={activeTab === n.id}
                className={`${styles.tab}${activeTab === n.id ? ` ${styles.tabOn}` : ''}`}
                aria-label={`Номер ${n.label.replace('№', '')}`}
                title={n.label}
                onClick={() => pick(n.id)}
              >
                {shortLabel(n.id, n.label)}
              </button>
            ))}
          </div>
        </div>
      )}

      {!ready ? (
        // Пока не пришёл ни прогресс, ни содержимое отмеченных номеров, НЕ показываем
        // «Нет избранных задач» — иначе список при каждом заходе на секунду мелькает
        // пустым, а потом резко наполняется. Лучше нейтральная загрузка.
        <div className={styles.empty} aria-busy="true">
          <p className={styles.emptyTitle}>Загрузка…</p>
        </div>
      ) : shown.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyStar} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" />
            </svg>
          </span>
          <p className={styles.emptyTitle}>Нет избранных задач</p>
          <p className={styles.emptyText}>
            Отмечай задачи звёздочкой внутри граней номера, и они соберутся здесь, в одном месте.
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {shown.map((it) => (
            <li key={it.id}>
              <FavoriteTaskCard
                info={it}
                href={`/learn/${courseId}/numbers/${it.number}?face=${it.face}&block=${it.block.id}&task=${it.index + 1}`}
                onUnstar={() => remove(it.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
