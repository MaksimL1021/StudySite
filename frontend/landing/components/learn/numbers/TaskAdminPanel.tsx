'use client';

import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { requireAccessToken } from '@/lib/auth-api';
import { useEditMode } from '@/lib/edit-mode';
import {
  detachTaskFile,
  replaceTaskFile,
  updateTaskAnswer,
  updateTaskBody,
  type ContentTask,
  type FileSlot,
  type NumberTemplate,
} from '@/lib/content-api';

import { CondMarkdown } from './TaskCondition';
import numberStyles from './NumberScreen.module.css';
import styles from './TaskAdminPanel.module.css';

/**
 * Редакторская полоса под карточкой задачи: поправить ответ и заменить приложенный
 * файл с входными данными, не заходя на сервер со скриптами импорта.
 *
 * Видна только админу и помощникам в режиме редактора (`useEditMode`); у ученика
 * её нет, а если бы и была, сами эндпоинты отвечают 403. Панель намеренно тихая: тонкая пунктирная
 * рамка и текстовые кнопки, чтобы не спорить с самой задачей.
 *
 * После сохранения зовёт `onSaved`: экран номера перезапрашивает контент, потому
 * что ссылки на файлы подписанные и после замены должны выдаться заново.
 */
export function TaskAdminPanel({
  task,
  template,
  onSaved,
}: {
  task: ContentTask | undefined;
  /** Шаблон номера: файлы показываем только там, где они в номере бывают. */
  template: NumberTemplate | null;
  onSaved: () => void;
}) {
  // Снятие файла — удаление объекта, поэтому оно за админом, как и остальные
  // удаления в админке.
  const { editor, canDelete: canDetach } = useEditMode();
  const [confirmDetach, setConfirmDetach] = useState<FileSlot | null>(null);
  const [answer, setAnswer] = useState(task?.answer ?? '');
  // Условие правим отдельным разделом: он разворачивается, потому что markdown
  // длинный и постоянно держать его открытым мешало бы самой задаче.
  const [bodyOpen, setBodyOpen] = useState(false);
  const [body, setBody] = useState(task?.body_text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileA = useRef<HTMLInputElement>(null);
  const fileB = useRef<HTMLInputElement>(null);

  // Переключились на ДРУГУЮ задачу — поле показывает её ответ, а сообщения от
  // прошлой сбрасываются. На сам текст ответа не завязываемся намеренно: после
  // сохранения экран перезапрашивает номер, ответ приезжает новый, и «Ответ
  // сохранён» гасло бы в тот же кадр, не успев прочитаться.
  const taskId = task?.id;
  useEffect(() => {
    setAnswer(task?.answer ?? '');
    setBody(task?.body_text ?? '');
    setBodyOpen(false);
    setError(null);
    setNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- следим только за сменой задачи
  }, [taskId]);

  if (!editor || !task) return null;

  const report = (err: unknown, fallback: string) =>
    setError(err instanceof ApiError ? err.message : fallback);

  async function saveAnswer() {
    if (!task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updateTaskAnswer(task.id, answer.trim(), requireAccessToken());
      setNotice('Ответ сохранён');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось сохранить ответ.');
    } finally {
      setBusy(false);
    }
  }

  async function saveBody() {
    if (!task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updateTaskBody(task.id, body, requireAccessToken());
      setNotice(body.trim() ? 'Условие сохранено' : 'Условие снова берётся с картинки');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось сохранить условие.');
    } finally {
      setBusy(false);
    }
  }

  async function detach(slot: FileSlot) {
    if (!task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await detachTaskFile(task.id, slot, requireAccessToken());
      setNotice(slot === 'b' ? 'Файл «Б» снят' : 'Файл снят');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось снять файл.');
    } finally {
      setBusy(false);
      setConfirmDetach(null);
    }
  }

  async function upload(slot: FileSlot, input: HTMLInputElement | null) {
    const file = input?.files?.[0];
    if (!file || !task) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await replaceTaskFile(task.id, slot, file, requireAccessToken());
      setNotice(slot === 'b' ? 'Файл «Б» заменён' : 'Файл заменён');
      onSaved();
    } catch (err) {
      report(err, 'Не удалось загрузить файл.');
    } finally {
      setBusy(false);
      if (input) input.value = ''; // тот же файл можно выбрать повторно
    }
  }

  const answerChanged = answer.trim() !== (task.answer ?? '');
  const hasFileA = Boolean(task.file_url);
  // Файлы есть не в каждом номере. Кнопку показываем там, где номер их допускает
  // (или где файл у задачи уже есть — такой можно заменить всегда).
  const canFile = hasFileA || (template?.allows_file ?? false);
  const canFileB = Boolean(task.file_url_b) || (template?.allows_file_b ?? false);
  const accept = template?.file_suffixes.length
    ? template.file_suffixes.join(',')
    : '.txt,.csv,.xls,.xlsx,.ods';

  return (
    <div className={styles.panel}>
      <span className={styles.badge}>Редактор</span>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`ans-${task.subnumber}`}>
          Ответ
        </label>
        <input
          id={`ans-${task.subnumber}`}
          type="text"
          className={styles.input}
          value={answer}
          maxLength={4000}
          placeholder="ответ пока не добавлен"
          onChange={(e) => setAnswer(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className={styles.action}
          onClick={saveAnswer}
          disabled={busy || !answerChanged}
        >
          Сохранить
        </button>
      </div>

      {canFile && (
        <div className={styles.files}>
          <span className={styles.label}>{hasFileA ? 'Заменить файл' : 'Приложить файл'}</span>
          <label className={styles.action}>
            {hasFileA ? 'Файл А' : 'Выбрать'}
            <input
              ref={fileA}
              type="file"
              accept={accept}
              onChange={() => upload('a', fileA.current)}
              disabled={busy}
            />
          </label>
          {/* «Б» есть только там, где уже есть «А» и где номер такое допускает:
              это второй вариант входных данных, как у №27. */}
          {/* Снять ошибочно приложенный файл: спрашиваем вторым кликом, потому
              что объект удаляется из хранилища насовсем. */}
          {hasFileA &&
            canDetach &&
            (confirmDetach === 'a' ? (
              <>
                <span className={styles.label}>Снять файл?</span>
                <button
                  type="button"
                  className={styles.action}
                  onClick={() => detach('a')}
                  disabled={busy}
                >
                  Да, снять
                </button>
                <button
                  type="button"
                  className={styles.action}
                  onClick={() => setConfirmDetach(null)}
                  disabled={busy}
                >
                  Отмена
                </button>
              </>
            ) : (
              <button
                type="button"
                className={styles.action}
                onClick={() => setConfirmDetach('a')}
                disabled={busy}
              >
                Снять
              </button>
            ))}
          {hasFileA && canFileB && (
            <label className={styles.action}>
              {task.file_url_b ? 'Файл Б' : 'Добавить Б'}
              <input
                ref={fileB}
                type="file"
                accept={accept}
                onChange={() => upload('b', fileB.current)}
                disabled={busy}
              />
            </label>
          )}
        </div>
      )}

      {/* Условие: расшифровка скриншота в markdown с тем же превью, что видит
          ученик. Пустое поле возвращает условие к картинке. */}
      <div className={styles.bodyRow}>
        <button type="button" className={styles.action} onClick={() => setBodyOpen((o) => !o)}>
          {bodyOpen
            ? 'Свернуть условие'
            : task.body_text
              ? 'Править условие'
              : 'Расшифровать в текст'}
        </button>
        {bodyOpen && (
          <div className={styles.bodyEditor}>
            <textarea
              className={styles.input}
              value={body}
              rows={8}
              maxLength={20000}
              placeholder="Условие в markdown: таблицы, формулы через $…$, код тройными бэктиками."
              onChange={(e) => setBody(e.target.value)}
              disabled={busy}
            />
            {body.trim() !== '' && (
              <div className={styles.preview}>
                <span className={styles.label}>Так увидит ученик</span>
                <div className={numberStyles.condText}>
                  <CondMarkdown>{body}</CondMarkdown>
                </div>
              </div>
            )}
            <button
              type="button"
              className={styles.action}
              onClick={saveBody}
              disabled={busy || body === (task.body_text ?? '')}
            >
              Сохранить условие
            </button>
          </div>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {notice && !error && <p className={styles.notice}>{notice}</p>}
    </div>
  );
}
