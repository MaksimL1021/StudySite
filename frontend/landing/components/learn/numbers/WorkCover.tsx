import Image from 'next/image';

/**
 * Обложка работы: подложка плеера на странице разбора.
 *
 * Картинки заранее отрисованы в PNG (`public/covers/<номер>/<грань><индекс>.png`)
 * генератором `scripts/render-covers.mjs`. Раскладка обложки держится на замерах
 * ширины строк, которые в браузере считаются точно, а на сервере нет, поэтому
 * рисуем её один раз офлайн, а в приложении показываем готовый файл.
 *
 * Кадр 960 × 540 (16/9), файлы в двойном разрешении.
 */
export const COVER_W = 960;
export const COVER_H = 540;

/** Путь к обложке: `blockId` приходит в виде «kr-1», в имени файла дефис не нужен. */
export function workCoverSrc(cardId: string, blockId: string): string {
  return `/covers/${cardId}/${blockId.replace('-', '')}.png`;
}

export function WorkCover({
  cardId,
  blockId,
  className,
  alt,
}: {
  cardId: string;
  blockId: string;
  className?: string;
  /** Обложка дублирует то, что и так написано рядом, поэтому по умолчанию она декоративна. */
  alt?: string;
}) {
  return (
    <Image
      className={className}
      src={workCoverSrc(cardId, blockId)}
      width={COVER_W}
      height={COVER_H}
      alt={alt ?? ''}
      aria-hidden={alt ? undefined : true}
      priority
    />
  );
}
