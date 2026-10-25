'use client';

import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { getAccessToken } from '@/lib/auth-api';
import { COURSE_CONTENT, formatPrice, isoToRu } from '@/lib/courses';
import { getPaymentHistory } from '@/lib/payment-api';
import type { Payment } from '@/lib/types';

import styles from './profile.module.css';

/** Human course title for a payment row (falls back to the raw id). */
function courseTitle(courseId: string): string {
  return COURSE_CONTENT.find((course) => course.id === courseId)?.title ?? courseId;
}

/** «Разово» / «Помесячно» from the payment kind. */
function methodLabel(kind: Payment['kind']): string {
  return kind === 'installment' ? 'Помесячно' : 'Разово';
}

const STATUS_LABEL: Record<Payment['status'], string> = {
  paid: 'Оплачено',
  pending: 'Ожидает',
  failed: 'Ошибка',
};

export function PurchaseHistory() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[] | null>(null);

  useEffect(() => {
    let active = true;
    const token = getAccessToken();
    if (token === null) {
      setPayments([]);
      return;
    }
    getPaymentHistory(token)
      .then((rows) => {
        if (active) setPayments(rows);
      })
      .catch(() => {
        if (active) setPayments([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  const loading = payments === null;

  return (
    <>
      <header>
        <h1 className={styles.pageTitle}>История покупок</h1>
        <p className={styles.pageSub}>Все платежи и статусы по твоим курсам.</p>
      </header>

      {loading ? (
        <div className={styles.panel}>
          <p className={styles.note}>Загружаем историю…</p>
        </div>
      ) : payments.length > 0 ? (
        <div className={styles.panel}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Дата</th>
                  <th scope="col">Курс</th>
                  <th scope="col">Сумма</th>
                  <th scope="col">Способ</th>
                  <th scope="col">Статус</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((row) => (
                  <tr key={row.id}>
                    {/* Дата оплаты, а не заведения платежа: между ними может
                        пройти сколько угодно, а у незавершённых её нет вовсе. */}
                    <td>{isoToRu((row.paid_at ?? row.created_at).slice(0, 10))}</td>
                    <td>{courseTitle(row.course_id)}</td>
                    <td className={styles.amount}>{formatPrice(row.amount)}</td>
                    <td>{methodLabel(row.kind)}</td>
                    <td>
                      <span className={styles.badge}>{STATUS_LABEL[row.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>Оплата вручную, без автосписаний.</p>
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Покупок пока нет</p>
          <p className={styles.emptyText}>Когда оплатишь курс, платёж появится в этой таблице.</p>
        </div>
      )}
    </>
  );
}
