'use client';

import Link from 'next/link';

import { useState } from 'react';

import { ApiError } from '@/lib/api';
import { useEditMode } from '@/lib/edit-mode';
import { useSolvedVariants } from '@/lib/use-solved-variants';
import { useVariants } from '@/lib/variants';
import type { VariantRow } from '@/lib/variants-api';

import { VariantForm } from './VariantForm';
import styles from './VariantsScreen.module.css';

/**
 * Раздел курса «Варианты» — витрина по учебным годам. Год открывается зелёной
 * плитой с его подписью, дальше идут разделы (категория либо автор), а в них
 * плитки вариантов. Всё берётся из витрины сервиса `content` (её правит
 * админка): экран ничего не знает ни про категории, ни про авторов, ни про
 * число лет.
 *
 * У каждой плитки справа галочка «решено»: ученик сам отмечает, что вариант уже
 * прорешал (localStorage по курсу, см. use-solved-variants). Галочка — отдельная
 * кнопка поверх плитки, поэтому не открывает ссылку.
 *
 * Плитка сразу открывает источник в новой вкладке. Страница разбора доступна
 * отдельно из редакторских действий под плиткой.
 *
 * Правка витрины («+ Вариант», «Изменить», «Удалить») видна только в режиме
 * редактора: тумблер в шапке курса (`lib/edit-mode`). Выключен — витрина как у ученика.
 */
export function VariantsScreen({ courseId }: { courseId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);
  const { years, ready, create, update, remove, saveVideo } = useVariants();
  const { editor, canDelete } = useEditMode();
  // Админка: 'new' — форма добавления, иначе правка варианта с этим id.
  const [editing, setEditing] = useState<VariantRow | 'new' | null>(null);
  // Вариант создан, а его разбор не доехал: форму закрываем (вариант-то уже в
  // витрине, и повторное «Добавить» упёрлось бы в занятый id), но сказать об
  // этом надо — иначе редактор уверен, что видео залилось.
  const [notice, setNotice] = useState<string | null>(null);

  if (editing !== null) {
    const known = years.flatMap((y) => y.sections.map((s) => ({ year: y.year, section: s.title })));
    return (
      <VariantForm
        variant={editing === 'new' ? null : editing}
        known={known}
        onSubmit={async (draft, razbor, onProgress) => {
          if (editing !== 'new') {
            await update(editing.id, draft);
            setEditing(null);
            return;
          }
          // Сначала сам вариант: без него разбор некуда класть. Ошибка здесь
          // оставляет форму открытой с заполненными полями — её покажет форма.
          await create(draft);
          if (razbor.file) {
            try {
              await saveVideo(draft.id, razbor, onProgress);
            } catch (err) {
              const why = err instanceof ApiError ? err.message : 'загрузка оборвалась';
              setNotice(
                `Вариант «${draft.name}» создан, но разбор не загрузился: ${why}. ` +
                  'Залей его на странице варианта.',
              );
            }
          }
          setEditing(null);
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className="sr-only">Варианты</h1>
        {editor && (
          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.addVariant}
              onClick={() => {
                setNotice(null);
                setEditing('new');
              }}
            >
              + Вариант
            </button>
          </div>
        )}
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        {ready && years.length === 0 && <p className={styles.empty}>Вариантов пока нет.</p>}
        {years.map((y) => (
          <section key={y.year} className={styles.yearBlock}>
            <header className={styles.hero}>
              <h2 className={styles.title}>
                Учебный год
                <span className={styles.year}>{y.year}</span>
              </h2>
            </header>

            {y.sections.map((s) => (
              <section key={s.title} className={styles.section}>
                <div className={styles.secHead}>
                  <h3 className={styles.secTitle}>{s.title}</h3>
                  <span className={styles.secLine} aria-hidden="true" />
                  <span className={styles.secCount}>{s.items.length}</span>
                </div>
                <ul className={styles.grid}>
                  {s.items.map((v) => (
                    <li key={v.id}>
                      <VariantCard
                        courseId={courseId}
                        variant={v}
                        done={solved.has(v.id)}
                        onToggle={toggle}
                        editor={editor}
                        canDelete={canDelete}
                        onEdit={() => setEditing(v)}
                        onDelete={() => remove(v.id)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function VariantCard({
  courseId,
  variant,
  done,
  onToggle,
  editor,
  canDelete,
  onEdit,
  onDelete,
}: {
  courseId: string;
  variant: VariantRow;
  done: boolean;
  onToggle: (id: string) => void;
  editor: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}) {
  const cls = [styles.card, done ? styles.done : ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <span className={styles.bar} aria-hidden="true" />
      <button
        type="button"
        className={styles.check}
        aria-pressed={done}
        aria-label={
          done
            ? `Снять отметку «решено» с «${variant.name}»`
            : `Отметить «${variant.name}» решённым`
        }
        onClick={() => onToggle(variant.id)}
      >
        <svg className={styles.checkIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
      </button>
      <a
        className={styles.face}
        href={variant.source_url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${variant.name} (откроется в новой вкладке)`}
      >
        <span className={styles.name}>{variant.name}</span>
      </a>
      {/* Редакторские действия лежат под плиткой, чтобы не спорить с галочкой
          «решено» и не мешать ученической раскладке. */}
      {editor && (
        <div className={styles.editorRow}>
          <Link className={styles.editorBtn} href={`/learn/${courseId}/variants/${variant.id}`}>
            Разбор
          </Link>
          <button type="button" className={styles.editorBtn} onClick={onEdit}>
            Изменить
          </button>
          {canDelete && (
            <button
              type="button"
              className={`${styles.editorBtn} ${styles.editorDanger}`}
              onClick={onDelete}
            >
              Удалить
            </button>
          )}
        </div>
      )}
    </div>
  );
}
