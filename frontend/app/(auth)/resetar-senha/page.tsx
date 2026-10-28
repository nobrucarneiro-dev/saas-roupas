import { Suspense } from 'react';
import type { Metadata } from 'next';
import ResetarSenhaForm from './ResetarSenhaForm';
import { AuthPageShell } from '@/components/auth/AuthPageShell';

export const metadata: Metadata = {
  title: 'Redefinir senha',
};

function FormSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="text-center space-y-1">
        <div className="h-7 bg-gray-200 rounded w-40 mx-auto" />
        <div className="h-4 bg-gray-100 rounded w-64 mx-auto" />
      </div>
      <div className="space-y-4">
        <div className="h-10 bg-gray-100 rounded-lg" />
        <div className="h-10 bg-gray-100 rounded-lg" />
        <div className="h-10 bg-gray-100 rounded-lg" />
        <div className="h-10 bg-indigo-100 rounded-lg" />
      </div>
    </div>
  );
}

export default function ResetarSenhaPage() {
  return (
    <AuthPageShell>
      <Suspense fallback={<FormSkeleton />}>
        <ResetarSenhaForm />
      </Suspense>
    </AuthPageShell>
  );
}
