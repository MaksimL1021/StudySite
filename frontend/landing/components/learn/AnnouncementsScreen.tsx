'use client';

import { useRef, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { ApiError } from '@/lib/api';
import { announcementDateParts, formatAnnouncementDate } from '@/lib/announcements-data';
import { useAnnouncements } from '@/lib/announcements';
import { useEditMode } from '@/lib/edit-mode';
import { useAnnouncementsRead } from '@/lib/use-announcements';
import type { Announcement, AnnouncementDraft } from '@/lib/announcements-api';

import styles from './AnnouncementsScreen.module.css';

/**
 * Course-interior «Объявления» — a one-way broadcast feed. Spec: Confluence
 * «Под ключ · Раздел „Объявления"». No local second row (single screen). The
 * feed is reverse-chronological; each card carries an unread green dot (top
 * right) until the student ticks it read manually. Read-state is shared with the
 * course header via useAnnouncementsRead, so the header dot goes dark once the
 * last card is ticked. Screen title and the static intro plate are dropped by
 * author's request: the feed starts right under the course header.
 *
 * Здесь же и редакторская часть: админ и помощники в режиме редактора пишут объявления
 * прямо в ленте — форма это та же карточка, что и опубликованное объявление,
 * чтобы видеть результат на месте. Ученик редакторских кнопок не видит, а если
 * увидит (подменив роль в браузере), запись всё равно отобьёт бэкенд.
 *
 * Текст объявления - markdown узкого набора (`AnnouncementText`): ссылку прячем под
 * словом, чтобы в ленте не висели голые адреса.
 */
export function AnnouncementsScreen() {
  // Удаление — только у админа: помощник пишет и правит (см. `require_admin`
  // в сервисе content). Кнопку, которую всё равно отобьёт бэкенд, не рисуем.
  const { editor, canDelete } = useEditMode();
  const { items, ready: feedReady, create, update, remove } = useAnnouncements();
  const { read, ready, toggle } = useAnnouncementsRead();
  const [composing, setComposing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.feed} aria-busy={!ready}>
          {editor &&
            (composing ? (
              <AnnouncementForm
                submitLabel="Опубликовать"
                onSubmit={async (draft) => {
                  await create(draft);
                  setComposing(false);
                }}
                onCancel={() => setComposing(false)}
              />
            ) : (
              <button type="button" className={styles.newCard} onClick={() => setComposing(true)}>
                <span className={styles.newPlus} aria-hidden="true">
                  +
                </span>
                Новое объявление
              </button>
            ))}

          {items.map((a) =>
            editingId === a.id ? (
              <AnnouncementForm
                key={a.id}
                initial={a}
                submitLabel="Сохранить"
                onSubmit={async (draft) => {
                  await update(a.id, draft);
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <Card
                key={a.id}
                item={a}
                isRead={read.has(a.id)}
                onToggle={() => toggle(a.id)}
                editor={editor}
                canDelete={canDelete}
                onEdit={() => setEditingId(a.id)}
                onDelete={() => remove(a.id)}
              />
            ),
          )}

          {feedReady && items.length === 0 && !composing && (
            <p className={styles.empty}>
              {editor
                ? 'Объявлений пока нет. Напиши первое: оно появится у всех, у кого есть доступ к курсу.'
                : 'Объявлений пока нет. Здесь появятся новости курса.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Card({
  item,
  isRead,
  onToggle,
  editor,
  canDelete,
  onEdit,
  onDelete,
}: {
  item: Announcement;
  isRead: boolean;
  onToggle: () => void;
  editor: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}) {
  // Удаление подтверждается на месте (вторым кликом): нативный confirm выбивается
  // из экрана, а объявление видят все ученики курса, так что промах дорогой.
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось удалить объявление.');
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <article className={`${styles.card} ${styles.cardDated}${isRead ? ` ${styles.cardRead}` : ''}`}>
      <DateColumn iso={item.date} />
      <div className={styles.cardBody}>
        {!isRead && <span className={styles.unread} aria-label="Не прочитано" />}
        <h2 className={styles.cardTitle}>{item.title}</h2>
        <AnnouncementText>{item.text}</AnnouncementText>
        <div className={styles.cardFoot}>
          <label className={styles.readRow}>
            <input type="checkbox" checked={isRead} onChange={onToggle} />
            <span className={styles.readBox} aria-hidden="true">
              <svg className={styles.check} viewBox="0 0 24 24" fill="none">
                <path
                  className={styles.checkPath}
                  pathLength={1}
                  d="M6 12.5 L10 16.5 L18 7.5"
                  stroke="#fff"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className={styles.readLabel}>
              {isRead ? 'Прочитано' : 'Отметить прочитанным'}
            </span>
          </label>

          {editor && (
            <div className={styles.editorActions}>
              {confirming ? (
                <>
                  <span className={styles.confirmText}>Удалить объявление?</span>
                  <button
                    type="button"
                    className={styles.dangerBtn}
                    onClick={doDelete}
                    disabled={busy}
                  >
                    Да, удалить
                  </button>
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => setConfirming(false)}
                    disabled={busy}
                  >
                    Отмена
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className={styles.linkBtn} onClick={onEdit}>
                    Изменить
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      onClick={() => setConfirming(true)}
                    >
                      Удалить
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        {error && <p className={styles.formError}>{error}</p>}
      </div>
    </article>
  );
}

/** Дата колонкой слева: крупное число, месяц, год. Пока объявление не прочитано,
 *  колонка подкрашена зелёным, после галочки становится белой, как вся карточка. */
function DateColumn({ iso }: { iso: string }) {
  const { day, month, year } = announcementDateParts(iso);
  return (
    <time className={styles.dateCol} dateTime={iso} aria-label={formatAnnouncementDate(iso)}>
      <span className={styles.dateDay}>{day}</span>
      <span className={styles.dateMonth}>{month}</span>
      <span className={styles.dateYear}>{year}</span>
    </time>
  );
}

/** Что разрешено в тексте объявления. Список белый, а не чёрный: объявление это
 *  короткая новость курса, заголовки, картинки и таблицы ей не нужны, а всё, чего
 *  тут нет, отрисуется обычным текстом. */
const ALLOWED = ['p', 'a', 'strong', 'em', 'del', 'ul', 'ol', 'li', 'code', 'br'];

/** Протоколы, которым разрешено становиться ссылкой. Текст объявления пишет человек,
 *  но прав у помощника меньше, чем у админа, и `javascript:` в ленте курса не должен
 *  становиться кликабельным ни при какой опечатке. */
function safeHref(url: string): string {
  try {
    const parsed = new URL(url, 'https://sfc.invalid');
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? url : '';
  } catch {
    return '';
  }
}

/**
 * Текст объявления: markdown, из которого реально нужна одна вещь - ссылка под
 * словом («запись [тут](https://…)»), а не голый адрес посреди фразы. Стек тот же,
 * что у условий задач (`CondMarkdown`), формул тут не бывает, поэтому KaTeX не
 * подключаем.
 *
 * Переносы строк редактор ставит руками и ждёт их на экране, поэтому `pre-wrap`
 * висит на абзацах и пунктах списка (в markdown одиночный перенос схлопнулся бы в
 * пробел). На всей карточке его держать нельзя: между блоками остаются служебные
 * переводы строки, и они дали бы пустые полосы.
 */
function AnnouncementText({ children }: { children: string }) {
  return (
    <div className={styles.text}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        allowedElements={ALLOWED}
        unwrapDisallowed
        urlTransform={safeHref}
        components={{
          a: ({ href, children: label }) =>
            // Адрес не прошёл проверку (urlTransform вернул пустую строку) - оставляем
            // подпись обычным текстом: пустой href увёл бы по клику на саму страницу.
            href ? (
              <a
                className={styles.link}
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                {label}
                <svg
                  className={styles.linkArrow}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M7 17 17 7M8 7h9v9"
                    stroke="currentColor"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            ) : (
              <>{label}</>
            ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** Сегодняшняя дата как «YYYY-MM-DD» по местному времени (не UTC: иначе вечером
 *  форма подставляет завтрашний день). */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Форма объявления: она же карточка ленты, только поля редактируемые. Служит и
 * для новой записи, и для правки существующей (`initial`).
 */
function AnnouncementForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Announcement;
  submitLabel: string;
  onSubmit: (draft: AnnouncementDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(initial?.date ?? today());
  const [title, setTitle] = useState(initial?.title ?? '');
  const [text, setText] = useState(initial?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  /** Обернуть выделенное слово в ссылку и поставить курсор в адрес. Руками набирать
   *  квадратные скобки с круглыми - ровно та морока, из-за которой ссылку в итоге
   *  вставляют голым адресом. */
  function insertLink() {
    const field = textRef.current;
    if (!field) return;
    const from = field.selectionStart;
    const to = field.selectionEnd;
    const label = text.slice(from, to) || 'текст ссылки';
    const PREFIX = 'https://';
    setText(`${text.slice(0, from)}[${label}](${PREFIX})${text.slice(to)}`);
    // Курсор - сразу после «https://», чтобы дописать адрес. Ставим после перерисовки:
    // до неё в поле ещё старый текст, и позиция уехала бы.
    const caret = from + 1 + label.length + 2 + PREFIX.length;
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(caret, caret);
    });
  }

  const filled = title.trim() !== '' && text.trim() !== '' && date !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!filled) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ date, title: title.trim(), text: text.trim() });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить объявление.');
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.card} ${styles.formCard}`} onSubmit={submit}>
      <label className="sr-only" htmlFor="ann-date">
        Дата объявления
      </label>
      <input
        id="ann-date"
        type="date"
        className={styles.dateInput}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />

      <label className="sr-only" htmlFor="ann-title">
        Заголовок
      </label>
      <input
        id="ann-title"
        type="text"
        className={styles.titleInput}
        placeholder="Заголовок"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        required
      />

      <label className="sr-only" htmlFor="ann-text">
        Текст объявления
      </label>
      <div className={styles.textTools}>
        <button type="button" className={styles.toolBtn} onClick={insertLink}>
          Ссылка
        </button>
        <span className={styles.textHint}>
          Ссылка прячется под словом: [разбор вчерашней работы](адрес)
        </span>
      </div>
      <textarea
        id="ann-text"
        ref={textRef}
        className={styles.textInput}
        placeholder="Текст объявления: что произошло и что делать ученику."
        value={text}
        maxLength={4000}
        rows={5}
        onChange={(e) => setText(e.target.value)}
        required
      />

      {error && <p className={styles.formError}>{error}</p>}

      <div className={styles.formActions}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !filled}>
          {busy ? 'Сохраняем…' : submitLabel}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}
