/**
 * Иконка «панель слева» для кнопок сворачивания. Залитая колонка = панель на месте,
 * пустая = уехала. Стрелки здесь намеренно нет: по иконке видно, ЧТО сворачивается.
 * Общая для «Содержания» Python и фильтра «Избранного»: приём один, рисунок один.
 */
export function PaneIcon({ filled = false, className }: { filled?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="currentColor" strokeWidth={1.7} />
      <path d="M9.4 4.5 L9.4 19.5" stroke="currentColor" strokeWidth={1.7} />
      {filled ? (
        <path d="M4.6 5.7 L8.2 5.7 L8.2 18.3 L4.6 18.3 Z" fill="currentColor" opacity={0.2} />
      ) : null}
    </svg>
  );
}
