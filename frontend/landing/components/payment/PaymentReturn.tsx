'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { getAccessToken } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { getPayment } from '@/lib/payment-api';
import type { Payment } from '@/lib/types';

import styles from './PaymentReturn.module.css';

/** Как часто спрашиваем статус и сколько всего ждём. Уведомление банка обычно
 *  приходит за секунды, но сеть между нами и банком не наша, поэтому даём минуту
 *  с небольшим, а дальше предлагаем посмотреть в истории покупок. */
const POLL_MS = 2000;
const GIVE_UP_MS = 90_000;

/**
 * Экран возврата с формы Т-Банка. Банк приводит сюда ученика и ПАРАЛЛЕЛЬНО шлёт
 * уведомление на наш вебхук, по которому и выдаётся доступ.
 *
 * Поэтому экран ничего не подтверждает сам, а ждёт: опрашивает статус платежа,
 * пока тот не станет `paid` либо `failed`. Выдавать доступ по факту возврата
 * нельзя — этот адрес ученик может открыть руками, не заплатив.
 *
 * Как только платёж оплачен, обновляем доступы в сессии, чтобы кнопки на курсе
 * сразу стали «Перейти», а не «Купить».
 */
export function PaymentReturn({ paymentId }: { paymentId: string }) {
  const { refreshAccess } = useAuth();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tooLong, setTooLong] = useState(false);
  // refreshAccess меняется между рендерами, а перезапускать из-за этого опрос
  // незачем: держим его в ref и зовём один раз, когда платёж станет оплаченным.
  const refresh = useRef(refreshAccess);
  refresh.current = refreshAccess;

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const startedAt = Date.now();

    const tick = async () => {
      try {
        const fresh = await getPayment(token, paymentId);
        if (stopped) return;
        setPayment(fresh);
        if (fresh.status === 'paid') {
          await refresh.current();
          return;
        }
        if (fresh.status === 'failed') return;
        if (Date.now() - startedAt > GIVE_UP_MS) {
          setTooLong(true);
          return;
        }
        timer = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (stopped) return;
        setError(err instanceof ApiError ? err.message : 'Не удалось узнать статус платежа.');
      }
    };
    void tick();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [paymentId]);

  const status = payment?.status;

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.card} aria-busy={!status || status === 'pending'}>
          {error ? (
            <>
              <h1 className={styles.title}>Не удалось узнать статус</h1>
              <p className={styles.text}>{error}</p>
              <p className={styles.text}>
                Деньги при этом могли списаться. Загляни в историю покупок: если платёж прошёл, он
                будет там.
              </p>
            </>
          ) : status === 'paid' ? (
            <>
              <h1 className={styles.title}>Оплата прошла</h1>
              <p className={styles.text}>Доступ к курсу уже открыт.</p>
            </>
          ) : status === 'failed' ? (
            <>
              <h1 className={styles.title}>Оплата не прошла</h1>
              <p className={styles.text}>
                Банк отклонил платёж или его отменили. Деньги не списаны, можно попробовать ещё раз.
              </p>
            </>
          ) : tooLong ? (
            <>
              <h1 className={styles.title}>Банк пока молчит</h1>
              <p className={styles.text}>
                Подтверждение идёт дольше обычного. Если деньги списались, доступ откроется сам:
                страницу можно закрыть и проверить историю покупок через пару минут.
              </p>
            </>
          ) : (
            <>
              <h1 className={styles.title}>Ждём подтверждение банка</h1>
              <p className={styles.text}>
                Это занимает несколько секунд. Страницу закрывать не нужно.
              </p>
              <span className={styles.pulse} aria-hidden="true" />
            </>
          )}

          <div className={styles.actions}>
            <Link href="/profile/payment" className="btn btn-primary btn-sm">
              Оплата и доступ
            </Link>
            <Link href="/profile/history" className="btn btn-outline btn-sm">
              История покупок
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
