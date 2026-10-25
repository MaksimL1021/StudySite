'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { forgotPassword } from '@/lib/auth-api';

import styles from './AuthForm.module.css';
import { ResetPasswordForm } from './ResetPasswordForm';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Что-то пошло не так. Попробуйте ещё раз.');
      setSubmitting(false);
    }
  }

  // Step two: the code has been emailed — collect it plus the new password.
  if (sent) {
    return <ResetPasswordForm initialEmail={email} />;
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Сброс пароля</h1>
        <p className={styles.subtitle}>Укажите почту, и мы пришлём код для сброса пароля.</p>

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

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? 'Подождите…' : 'Прислать код'}
          </button>
        </form>

        <p className={styles.switch}>
          Вспомнили пароль? <Link href="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
}
