import { Suspense } from 'react';

import type { Metadata } from 'next';

import { VerifyEmailClient } from '@/components/auth/VerifyEmailClient';

export const metadata: Metadata = { title: 'Подтверждение почты, SFC' };

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyEmailClient />
    </Suspense>
  );
}
