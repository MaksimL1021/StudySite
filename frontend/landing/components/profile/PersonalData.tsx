'use client';

import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { confirmEmailChange, requestEmailChange, updateName } from '@/lib/user-api';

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

  const [editing, setEditing] = useState<'name' | 'email' | 'email-code' | null>(null);
  const [nameValue, setNameValue] = useState('');
  const [emailValue, setEmailValue] = useState('');
  const [codeValue, setCodeValue] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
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

  function startEmail() {
    reset();
    setEmailValue('');
    setCodeValue('');
    setEditing('email');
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

  async function saveEmail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const target = emailValue.trim();
    try {
      await requestEmailChange(requireToken(), target);
      setPendingEmail(target);
      setCodeValue('');
      setEditing('email-code');
      setNotice(`Код отправлен на ${target}. Введите его, чтобы подтвердить смену почты.`);
    } catch (err) {
      setError(messageFrom(err, 'Не удалось отправить код.'));
    } finally {
      setBusy(false);
    }
  }

  async function confirmEmail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await confirmEmailChange(requireToken(), codeValue);
      applyUser(updated);
      setEditing(null);
      setNotice('Почта обновлена.');
    } catch (err) {
      setError(messageFrom(err, 'Не удалось подтвердить код.'));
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
            <dd className={styles.rowValue}>
              {editing === 'email' ? (
                <form className={styles.editForm} onSubmit={saveEmail}>
                  <input
                    className={styles.textInput}
                    type="email"
                    value={emailValue}
                    onChange={(e) => setEmailValue(e.target.value)}
                    placeholder="Новый адрес почты"
                    required
                    autoFocus
                  />
                  <p className={styles.fieldHint}>
                    На новый адрес придёт шестизначный код. Почта изменится только после его ввода.
                  </p>
                  <div className={styles.editActions}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Отправить код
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
              ) : editing === 'email-code' ? (
                <form className={styles.editForm} onSubmit={confirmEmail}>
                  <input
                    className={styles.textInput}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    value={codeValue}
                    onChange={(e) => setCodeValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Код из письма"
                    required
                    autoFocus
                  />
                  <p className={styles.fieldHint}>
                    Введите код, отправленный на {pendingEmail}.
                  </p>
                  <div className={styles.editActions}>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={busy || codeValue.length < 6}
                    >
                      Подтвердить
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
                  <span>{user.email}</span>
                  <button type="button" className={styles.editBtn} onClick={startEmail}>
                    Изменить
                  </button>
                </div>
              )}
            </dd>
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
