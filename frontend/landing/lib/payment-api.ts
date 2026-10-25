/** Payment API calls (payment service). Authed — takes the access token. */
import { apiFetch } from './api';
import type { Payment, PaymentKind, PaymentStart } from './types';

/**
 * Завести платёж за курс. Доступ по этому запросу НЕ выдаётся: в ответе приходит
 * ссылка на форму Т-Банка, и доступ появляется после того, как банк пришлёт нам
 * уведомление об оплате.
 *
 * Исключение — стенд без настроенного терминала: там `payment_url` равен null, а
 * платёж уже оплачен (так локальная разработка работает без боевых ключей).
 */
export function createPayment(
  token: string,
  courseId: string,
  kind: PaymentKind,
): Promise<PaymentStart> {
  return apiFetch<PaymentStart>('/payments', {
    method: 'POST',
    token,
    body: { course_id: courseId, kind },
  });
}

/** Статус одного платежа: по нему экран возврата ждёт уведомления банка. */
export function getPayment(token: string, paymentId: string): Promise<Payment> {
  return apiFetch<Payment>(`/payments/${encodeURIComponent(paymentId)}`, { token });
}

/** The current user's purchase history, newest first. */
export function getPaymentHistory(token: string): Promise<Payment[]> {
  return apiFetch<Payment[]>('/payments/me', { token });
}
