'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { ApiError } from '@/lib/api';
import { useEditMode } from '@/lib/edit-mode';
import {
  parseTimecodes,
  timecodesError,
  razborSize,
  timecodesToText,
  RAZBOR_ACCEPT,
  type Timecode,
} from '@/lib/razbor';

import styles from './numbers/TaskAdminPanel.module.css';

/**
 * Редакторская полоса разбора: файл видео и таймкоды к нему.
 *
 * Один компонент на все разборы курса: работа номера и вариант устроены
 * одинаково (файл лежит у нас, таймкоды в базе), поэтому и правятся одинаково.
 * Что именно сохраняем, знает вызывающий экран — он передаёт `onSave`/`onDelete`.
 *
 * Стоит под самим плеером, чтобы правка была видна там же, где результат. Видна
 * только редактору; убрать разбор может админ, как и везде в админке.
 *
 * У кнопки есть проценты: разбор весит сотни мегабайт и едет минутами.
 */
export function VideoAdmin({
  resetKey,
  hasVideo,
  timecodes,
  hint,
  onSave,
  onDelete,
}: {
  /** Сменился — поля показывают другой разбор (другая работа, другой вариант). */
  resetKey: string;
  hasVideo: boolean;
  timecodes: Timecode[];
  /** Короткая подсказка рядом с кнопкой, например число задач в работе. */
  hint?: ReactNode;
  onSave: (
    draft: { timecodes: Timecode[]; file?: File | null },
    onProgress: (percent: number) => void,
  ) => Promise<void>;
  /** Не передан — убирать разбор нельзя (не админ или его и нет). */
  onDelete?: () => Promise<void>;
}) {
  const mode = useEditMode();
  const editor = mode.editor;
  const canDelete = mode.canDelete && hasVideo && onDelete !== undefined;
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [text, setText] = useState(timecodesToText(timecodes));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Перешли на ДРУГОЙ разбор — поля показывают его. На сами таймкоды не
  // завязываемся: после сохранения экран обновляет данные, и сообщение «Разбор
  // загружен» гасло бы в тот же кадр, не успев прочитаться. Поля при этом всё
  // равно верные: их только что отправили из этой же формы.
  useEffect(() => {
    setFile(null);
    setProgress(null);
    setText(timecodesToText(timecodes));
    setError(null);
    setNotice(null);
    setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- следим за сменой разбора
  }, [resetKey]);

  if (!editor) return null;

  async function save() {
    setNotice(null);
    const bad = timecodesError(text);
    if (bad) {
      setError(bad);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave({ timecodes: parseTimecodes(text), file }, setProgress);
      setFile(null);
      setNotice(file ? 'Разбор загружен' : 'Таймкоды сохранены');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить разбор.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function remove() {
    if (!onDelete) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await onDelete();
      setFile(null);
      setText('');
      setNotice('Разбор убран');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось убрать разбор.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className={styles.panel}>
        <span className={styles.badge}>Редактор</span>
        <button type="button" className={styles.action} onClick={() => setOpen(true)}>
          {hasVideo ? 'Изменить разбор' : 'Добавить разбор'}
        </button>
        {notice && <p className={styles.notice}>{notice}</p>}
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <span className={styles.badge}>Разбор</span>

      <div className={styles.field}>
        <span className={styles.label}>Файл</span>
        <label className={styles.action}>
          {file ? file.name : hasVideo ? 'Заменить файл разбора' : 'Выбрать файл разбора'}
          <input
            type="file"
            accept={RAZBOR_ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={busy}
          />
        </label>
        {file && <span className={styles.label}>{razborSize(file)}</span>}
        {hasVideo && !file && <span className={styles.label}>разбор уже загружен</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`video-tc-${resetKey}`}>
          Таймкоды
        </label>
        <textarea
          id={`video-tc-${resetKey}`}
          className={styles.input}
          value={text}
          rows={4}
          placeholder={'00:00 Вступление\n02:40 Задача 1'}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
        />
      </div>

      {hint && <span className={styles.label}>{hint}</span>}

      <button
        type="button"
        className={styles.action}
        onClick={save}
        disabled={busy || (!file && !hasVideo)}
      >
        {progress !== null && progress < 100 ? `Загрузка ${progress}%` : 'Сохранить'}
      </button>
      {canDelete && (
        <button type="button" className={styles.action} onClick={remove} disabled={busy}>
          Убрать разбор
        </button>
      )}
      <button
        type="button"
        className={styles.action}
        onClick={() => setOpen(false)}
        disabled={busy}
      >
        Свернуть
      </button>

      {error && <p className={styles.error}>{error}</p>}
      {notice && !error && <p className={styles.notice}>{notice}</p>}
    </div>
  );
}
