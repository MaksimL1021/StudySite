'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { WorkDone } from './WorkDone';
import styles from './NumberScreen.module.css';

type Common = {
  /** Подпись отметки: утверждение, которое подтверждают галочкой (не приказ). */
  doneLabel: string;
  isDone: boolean;
  onToggleDone: () => void;
  /** Название под плеером (у разбора работы). Задано — плеер и таймкоды стоят
   *  строкой одной высоты, а под ними на всю ширину рамка: название и тумблер
   *  «пройдено», кликается целиком. Без него раскладка прежняя. */
  title?: ReactNode;
};

type WithVideo = Common & {
  /** Подложка плеера: обложка работы или информационного блока. */
  cover: ReactNode;
  /** Внутри настоящий плеер: габарит колонки тот же, что у пустой рамки, но свою
   *  обводку и фон колонка снимает, их рисует плеер, заполняя её целиком. */
  coverFits?: boolean;
  videoLabel: string;
  timecodes: { tc: string; label: string }[];
  at: number;
  onSeek: (index: number) => void;
  blank?: never;
};

type Blank = Common & {
  /** Разбора нет: плеер заменяется пунктирной рамкой с короткой фразой, а панель
   *  таймкодов остаётся на месте пустой. Раскладка при этом не меняется. */
  blank: { videoNote: ReactNode };
};

/**
 * Верх страницы разбора: плеер с обложкой слева, панель «Таймкоды» справа и
 * ручная отметка «пройдено» (с названием — тумблер в рамке под ними). Вынесен из `NumberScreen` без изменений (те же
 * классы `NumberScreen.module.css`), чтобы ровно тот же блок стоял на странице
 * информационного блока маршрута (`InfoScreen`): один макет, одно место правки.
 *
 * Второй режим (`blank`) для материалов без нашего разбора: раскладка та же до
 * пикселя, но вместо плеера пунктирная рамка с короткой фразой, а панель
 * таймкодов стоит пустой. Так страница не «переезжает» из-за отсутствия видео.
 *
 * Позиция плеера (`at`) живёт снаружи: у разбора работы клик по таймкоду
 * перематывает видео, но карточку задачи под ним не трогает. Подсветку строки
 * двигает и само воспроизведение — см. `useRazborPosition` рядом с плеером.
 */
export function WorkMedia(props: WithVideo | Blank) {
  const { doneLabel, isDone, onToggleDone, title } = props;
  const blank = props.blank;
  const at = props.blank ? -1 : props.at;

  // Подсвеченная глава уехала за край панели (видео идёт дальше, а глав много):
  // докручиваем панель к ней, как список глав на YouTube. Крутим только саму
  // панель, а не страницу (`scrollIntoView` потянул бы и её), и только если
  // строка не видна целиком, чтобы панель не дёргалась на каждой смене главы.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scrollRef.current;
    const row = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const bottom = top + row.offsetHeight;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: 'smooth' });
    }
  }, [at]);

  return (
    <div className={`${styles.headRow}${title ? ` ${styles.headRowTitled}` : ''}`}>
      <div
        className={`${styles.video}${blank ? ` ${styles.videoBlank}` : ''}${
          !blank && props.coverFits ? ` ${styles.videoFits}` : ''
        }`}
        // Картинкой помечаем только неподвижную обложку. У пустой рамки внутри
        // живой текст, а у настоящего плеера кнопки: роль `img` делает всё
        // содержимое «частью картинки», и скринридер не видел бы ни фразы, ни
        // кнопок плеера (у плеера своя подпись, `role="region"`).
        role={blank || props.coverFits ? undefined : 'img'}
        aria-label={blank || props.coverFits ? undefined : props.videoLabel}
      >
        {/* Обложка занимает плеер целиком; кнопки и таймкода поверх нет, позицию
            показывает панель «Таймкоды» справа. Настоящий плеер получит `at`. */}
        {blank ? <div className={styles.videoBlankText}>{blank.videoNote}</div> : props.cover}
      </div>
      {title && (
        <div className={`${styles.titleFrame}${isDone ? ` ${styles.titleFrameOn}` : ''}`}>
          <div className={styles.workTitle}>{title}</div>
          {/* Тумблер как «Параграф прочитан» в Python: подпись постоянная, состояние
              видно по тумблеру и заливке рамки. Невидимым слоем он растянут на всю
              рамку, поэтому кликается любое место. */}
          <button
            type="button"
            role="switch"
            aria-checked={isDone}
            className={styles.doneSwitch}
            onClick={onToggleDone}
          >
            <span className={styles.doneSwitchLabel}>{doneLabel}</span>
            <span className={styles.doneSwitchTrack} aria-hidden="true">
              <span className={styles.doneSwitchKnob} />
            </span>
          </button>
        </div>
      )}
      <div className={styles.sideCol}>
        <div className={styles.tcPanel}>
          <div className={styles.tcPanelInner}>
            <div className={styles.tcPanelHead}>Таймкоды</div>
            <div className={styles.tcScroll} ref={scrollRef}>
              {/* Без разбора список пустой: панель остаётся на месте, но текста
                  в ней нет. */}
              {blank ? null : (
                <ul className={styles.tcAll}>
                  {props.timecodes.map((t, k) => (
                    <li key={k}>
                      <button
                        type="button"
                        className={`${styles.tcAllItem}${
                          k === props.at ? ` ${styles.tcAllOn}` : ''
                        }`}
                        aria-label={`Перемотать на ${t.tc}, ${t.label}`}
                        aria-current={k === props.at ? 'true' : undefined}
                        onClick={() => props.onSeek(k)}
                      >
                        {/* Рельса-акцент активной строки: заливку даём ей, а не всей кнопке. */}
                        <span className={styles.tcAllRail} aria-hidden="true" />
                        <span className={styles.tcAllStack}>
                          <span className={styles.tcAllTime}>{t.tc}</span>
                          <span className={styles.tcAllNum}>{t.label}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
        {/* Ручная отметка «пройдено» под панелью таймкодов (с названием она в рамке
            названия, см. выше). Разметка общая со страницами без плеера, поэтому
            живёт в `WorkDone`. */}
        {!title && <WorkDone label={doneLabel} isDone={isDone} onToggle={onToggleDone} />}
      </div>
    </div>
  );
}
