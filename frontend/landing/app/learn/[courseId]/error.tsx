'use client';

import { useEffect } from 'react';
import Link from 'next/link';

import styles from './error.module.css';

/**
 * Граница ошибки для всего курса. Без неё любое исключение в дереве (например
 * рассинхрон маршрута и курса «Python с нуля», который валил `pyCourseId`)
 * роняло весь экран в дефолтный «Application error» без единой подсказки, что
 * случилось и куда идти дальше. Теперь поломка одного раздела остаётся внутри
 * курса: заголовок, кнопка «Попробовать снова» (React перемонтирует поддерево)
 * и выход на главную курса.
 */
export default function CourseError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Текст ошибки нужен в консоли: в проде сам экран его не показывает.
    console.error('Ошибка в разделе курса:', error);
  }, [error]);

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Что-то сломалось</h1>
      <p className={styles.text}>
        Раздел не удалось открыть. Обычно помогает перезагрузка: если нет, напишите нам, и мы
        починим.
      </p>
      {error.digest ? <p className={styles.digest}>Код ошибки: {error.digest}</p> : null}
      <div className={styles.actions}>
        <button type="button" className={styles.retry} onClick={reset}>
          Попробовать снова
        </button>
        {/* Корень сайта ведёт в курс: курс на площадке один, каталога нет. */}
        <Link href="/" className={styles.back}>
          На главную курса
        </Link>
      </div>
    </div>
  );
}
