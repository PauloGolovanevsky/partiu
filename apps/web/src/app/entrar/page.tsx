import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from './AuthForm';

export const metadata: Metadata = { title: 'Entrar' };

export default function EntrarPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <Suspense>
        <AuthForm />
      </Suspense>
    </div>
  );
}
