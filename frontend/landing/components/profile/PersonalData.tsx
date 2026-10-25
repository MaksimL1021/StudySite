'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { updateName } from '@/lib/user-api';

import styles from './profile.module.css';

function formatJoinDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function requireToken(): string {
  const token = getAccessToken();
  if (token === null) throw new ApiError(401, 'Сессия истекла. Войдите заново.');
  return token;
}

function messageFrom(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

export function PersonalData() {
  const { user, applyUser } = useAuth();

  const [editing, setEditing] = useState<'name' | null>(null);
  const [nameValue, setNameValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!user) return null;

  const reset = () => {
    setError(null);
    setNotice(null);
  };

  function startName() {
    reset();
    setNameValue(user!.full_name);
    setEditing('name');
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await updateName(requireToken(), nameValue.trim());
      applyUser(updated);
      setEditing(null);
      setNotice('Имя обновлено.');
    } catch (err) {
      setError(messageFrom(err, 'Не удалось сохранить имя.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>Личные данные</h1>
        <p className={styles.pageSub}>Основная информация твоего аккаунта.</p>
      </header>

      <div className={styles.panel}>
        {notice && <div className={styles.successMsg}>{notice}</div>}
        {error && <div className={styles.errorMsg}>{error}</div>}

        <dl className={styles.rows}>
          <div className={styles.row}>
            <dt className={styles.rowLabel}>Имя</dt>
            <dd className={styles.rowValue}>
              {editing === 'name' ? (
                <form className={styles.editForm} onSubmit={saveName}>
                  <input
                    className={styles.textInput}
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    maxLength={200}
                    required
                    autoFocus
                  />
                  <div className={styles.editActions}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Сохранить
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditing(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.valueRow}>
                  <span>{user.full_name}</span>
                  <button type="button" className={styles.editBtn} onClick={startName}>
                    Изменить
                  </button>
                </div>
              )}
            </dd>
          </div>

          <div className={styles.row}>
            <dt className={styles.rowLabel}>Email</dt>
            {/* Почту здесь не меняют: её ставит преподаватель, когда заводит
                аккаунт. Писем с кодом на площадке нет. */}
            <dd className={styles.rowValue}>{user.email}</dd>
          </div>

          <div className={styles.row}>
            <dt className={styles.rowLabel}>На платформе с</dt>
            <dd className={styles.rowValue}>{formatJoinDate(user.created_at)}</dd>
          </div>
        </dl>
      </div>
    </>
  );
}
