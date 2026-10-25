'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { resetPassword } from '@/lib/auth-api';

import styles from './AuthForm.module.css';
import { PasswordField } from './PasswordField';

/**
 * Set a new password using the six-digit code emailed by "forgot password".
 * `initialEmail` pre-fills the address when the form is reached straight from
 * the forgot-password step (the user still sees/can correct it).
 */
export function ResetPasswordForm({ initialEmail = '' }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email, code, password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось сменить пароль. Попробуйте ещё раз.',
      );
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Пароль обновлён</h1>
          <p className={styles.subtitle}>Теперь можно войти с новым паролем.</p>
          <Link href="/login" className={`btn btn-primary ${styles.submit}`}>
            Войти
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Новый пароль</h1>
        <p className={styles.subtitle}>
          Введите код из письма и придумайте новый пароль для входа.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="code">Код из письма</label>
            <input
              id="code"
              className={styles.codeInput}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
          <PasswordField
            id="password"
            label="Новый пароль"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
          />
          <PasswordField
            id="confirm_password"
            label="Подтвердите пароль"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
          />

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting || code.length < 6}
          >
            {submitting ? 'Подождите…' : 'Сменить пароль'}
          </button>
        </form>

        <p className={styles.switch}>
          <Link href="/login">Вернуться ко входу</Link>
        </p>
      </div>
    </div>
  );
}
