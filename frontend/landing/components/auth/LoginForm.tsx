'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { COURSE_ID } from '@/lib/course-profile';

import styles from './AuthForm.module.css';
import { PasswordField } from './PasswordField';

/**
 * Вход на площадку одного курса.
 *
 * Регистрации здесь нет и формы «создать аккаунт» тоже: аккаунты выдаёт
 * преподаватель в админке, он же называет ученику логин и пароль. Почты у
 * аккаунта нет вовсе, поэтому нет ни подтверждения, ни восстановления пароля:
 * забытый пароль меняет тот же преподаватель.
 *
 * Логин приводится к нижнему регистру прямо в поле: в базе он лежит так же, и
 * «Ivanov» с большой буквы иначе не пускал бы без единой подсказки почему.
 */
export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ username, password });
      // Сайт и есть курс, поэтому после входа человек попадает сразу в него.
      router.push(`/learn/${COURSE_ID}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Что-то пошло не так. Попробуйте ещё раз.');
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Вход</h1>
        <p className={styles.subtitle}>Войдите, чтобы продолжить обучение.</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="username">Логин</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.trim().toLowerCase())}
            />
          </div>
          <PasswordField
            id="password"
            label="Пароль"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? 'Подождите…' : 'Войти'}
          </button>
        </form>

        <p className={styles.switch}>Доступ выдаёт преподаватель: он же сообщает логин и пароль.</p>
      </div>
    </div>
  );
}
