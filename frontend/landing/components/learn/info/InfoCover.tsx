import { INFO_ART_SHAPES } from '@/lib/info-art-shapes';
import type { InfoBlock } from '@/lib/info-blocks';

import styles from './InfoCover.module.css';

/**
 * Обложка информационного блока: подложка плеера на его странице.
 *
 * Шаблон взят у обложек работ (`WorkCover`): слева текст, справа зелёная линза с
 * line-art. Отличие в содержании уровней — вместо «цифра + НОМЕР + тема» и типа
 * работы здесь название блока и подпись. Пропорции и кегли повторяют кадр
 * 960×540 генератора обложек, см. InfoCover.module.css.
 *
 * Обложка дублирует то, что написано на странице рядом, поэтому декоративна.
 */
export function InfoCover({ block, className }: { block: InfoBlock; className?: string }) {
  const shape = INFO_ART_SHAPES[block.art];
  return (
    <div className={`${styles.cover}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <span className={styles.disc} />
      {shape ? (
        <svg
          className={styles.art}
          viewBox="0 0 60 60"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: shape }}
        />
      ) : null}
      {block.display ? (
        // Финал курса: обложка набрана крупными буквами во всю высоту кадра,
        // подписи под ними нет.
        <div className={styles.display}>
          {block.display.map((line, i) => (
            <span
              key={line}
              // Акцент на последней строке: «THE» графитовый, «END» зелёный.
              className={`${styles.displayLine}${
                i === block.display!.length - 1 ? ` ${styles.displayAccent}` : ''
              }`}
            >
              {line}
            </span>
          ))}
        </div>
      ) : (
        <div className={styles.text}>
          <span className={styles.title}>{block.title}</span>
          {block.lead ? <span className={styles.lead}>{block.lead}</span> : null}
        </div>
      )}
    </div>
  );
}
