'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { resendVerification, verifyEmailCode } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';

import styles from './AuthForm.module.css';
import { PasswordField } from './PasswordField';

type Mode = 'login' | 'register';

const COPY = {
  login: {
    title: 'Вход',
    subtitle: 'Войдите, чтобы продолжить обучение.',
    submit: 'Войти',
    switchText: 'Нет аккаунта?',
    switchHref: '/register',
    switchLink: 'Зарегистрироваться',
  },
  register: {
    title: 'Регистрация',
    subtitle: 'Создайте аккаунт, чтобы начать.',
    submit: 'Создать аккаунт',
    switchText: 'Уже есть аккаунт?',
    switchHref: '/login',
    switchLink: 'Войти',
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const copy = COPY[mode];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set after a successful registration: we swap the form for a code-entry
  // panel (the six-digit code was emailed) and keep the password in memory so
  // we can log the user in automatically once the code checks out.
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [code, setCode] = useState('');
  // Set when login fails specifically because the email is not verified yet.
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsVerification(false);
    if (mode === 'register' && password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ email, password, full_name: fullName });
        setAwaitingCode(true);
        setSubmitting(false);
      } else {
        await login({ email, password });
        router.push('/courses');
      }
    } catch (err) {
      if (mode === 'login' && err instanceof ApiError && err.status === 403) {
        setNeedsVerification(true);
      }
      setError(err instanceof ApiError ? err.message : 'Что-то пошло не так. Попробуйте ещё раз.');
      setSubmitting(false);
    }
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await verifyEmailCode(email, code);
      // Verified — log in with the credentials still in memory and go home.
      await login({ email, password });
      router.push('/');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось подтвердить код. Попробуйте ещё раз.',
      );
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResent(false);
    setError(null);
    try {
      await resendVerification(email);
      setResent(true);
    } catch (err) {
      // Бэкенд намеренно отвечает одинаково для известной и неизвестной почты
      // (иначе по нему можно перебирать аккаунты), поэтому обычную ошибку
      // проглатываем и говорим «отправлено». Исключение — исчерпанный лимит
      // попыток: про него надо сказать, иначе человек ждёт письмо, которого
      // уже не будет.
      if (err instanceof ApiError && err.status === 429) setError(err.message);
      else setResent(true);
    }
  }

  /** Вход в неподтверждённый аккаунт: шлём новый код и открываем поле для него.
   *
   *  Раньше здесь была только кнопка «отправить ещё раз», а ввести код было
   *  негде: панель с полем показывалась ТОЛЬКО сразу после регистрации. Человек,
   *  до которого письмо не дошло (или который закрыл вкладку), оставался с
   *  аккаунтом, в который невозможно войти, и без единого способа это починить.
   */
  async function handleConfirmEmail() {
    setCode('');
    // Панель с полем открываем СРАЗУ, а письмо уходит фоном: отправка идёт через
    // внешний SMTP и занимает секунды, и если ждать её, кнопка выглядит мёртвой.
    setAwaitingCode(true);
    await handleResend();
  }

  if (awaitingCode) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Введите код</h1>
          <p className={styles.subtitle}>
            Мы отправили шестизначный код на <strong>{email}</strong>. Введите его, чтобы
            подтвердить почту и войти.
          </p>

          <form className={styles.form} onSubmit={handleVerify}>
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
                autoFocus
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

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className={styles.field}>
              <label htmlFor="full_name">Имя</label>
              <input
                id="full_name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}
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
          <PasswordField
            id="password"
            label="Пароль"
            value={password}
            onChange={setPassword}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          />
          {mode === 'login' && (
            <p className={styles.forgot}>
              <Link href="/forgot-password">Забыли пароль?</Link>
            </p>
          )}
          {mode === 'register' && (
            <PasswordField
              id="confirm_password"
              label="Подтвердите пароль"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
            />
          )}

          {error && <div className={styles.error}>{error}</div>}

          {needsVerification && (
            <div className={styles.resend}>
              <button type="button" className={styles.linkBtn} onClick={handleConfirmEmail}>
                Подтвердить почту: выслать код и ввести его
              </button>
            </div>
          )}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? 'Подождите…' : copy.submit}
          </button>
        </form>

        <p className={styles.switch}>
          {copy.switchText} <Link href={copy.switchHref}>{copy.switchLink}</Link>
        </p>
      </div>
    </div>
  );
}
