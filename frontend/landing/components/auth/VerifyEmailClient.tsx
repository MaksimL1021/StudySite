'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { resendVerification, verifyEmailCode } from '@/lib/auth-api';

import styles from './AuthForm.module.css';

/**
 * Standalone registration verification: enter the email plus the six-digit code
 * from the confirmation letter. This is the fallback for users who left the
 * registration screen before entering the code (the main flow verifies inline).
 */
export function VerifyEmailClient() {
  const [email, setEmail] = useState(useSearchParams().get('email') ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await verifyEmailCode(email, code);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось подтвердить код. Попробуйте ещё раз.',
      );
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResent(false);
    try {
      await resendVerification(email);
    } finally {
      setResent(true);
    }
  }

  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Почта подтверждена</h1>
          <p className={styles.subtitle}>Аккаунт активирован. Теперь можно войти.</p>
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
        <h1 className={styles.title}>Подтверждение почты</h1>
        <p className={styles.subtitle}>Введите email и шестизначный код из письма.</p>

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

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting || code.length < 6}
          >
            {submitting ? 'Подождите…' : 'Подтвердить'}
          </button>
        </form>

        <div className={styles.resend}>
          <button type="button" className={styles.linkBtn} onClick={handleResend}>
            Отправить код ещё раз
          </button>
          {resent && <span className={styles.hint}>Код отправлен.</span>}
        </div>
      </div>
    </div>
  );
}
