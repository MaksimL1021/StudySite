'use client';

/**
 * Покупка и продление курса — общее действие страницы курса и профиля.
 *
 * Платёж идёт через Т-Банк: сервис заводит его и отдаёт ссылку на форму банка,
 * мы уводим туда ученика и ждём его обратно на `/payment/<id>`. Доступ выдаётся
 * не здесь, а по уведомлению банка: вернуться на сайт можно и не заплатив.
 *
 * Стенд без настроенного терминала отвечает без ссылки (`payment_url` = null) —
 * там платёж уже оплачен, и мы просто обновляем доступы на месте, как раньше.
 *
 * Не вошёл — отправляем на /login.
 */

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ApiError } from './api';
import { getAccessToken } from './auth-api';
import { useAuth } from './auth';
import { createPayment } from './payment-api';
import type { PaymentKind } from './types';

export function usePurchase(): {
  buy: (courseId: string, kind: PaymentKind) => Promise<boolean>;
  /** `${courseId}:${kind}` currently being processed, or null. */
  busy: string | null;
  error: string | null;
} {
  const { isAuthed, refreshAccess } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buy = useCallback(
    async (courseId: string, kind: PaymentKind): Promise<boolean> => {
      const token = getAccessToken();
      if (!isAuthed || token === null) {
        router.push('/login');
        return false;
      }
      setError(null);
      setBusy(`${courseId}:${kind}`);
      try {
        const started = await createPayment(token, courseId, kind);
        if (started.payment_url) {
          // Уходим на форму банка. `busy` намеренно не снимаем: кнопка остаётся
          // занятой до тех пор, пока браузер действительно не ушёл со страницы.
          window.location.href = started.payment_url;
          return true;
        }
        await refreshAccess();
        setBusy(null);
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Не удалось оформить оплату');
        setBusy(null);
        return false;
      }
    },
    [isAuthed, refreshAccess, router],
  );

  return { buy, busy, error };
}
