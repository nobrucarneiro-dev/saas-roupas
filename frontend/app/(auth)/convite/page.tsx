import { Suspense } from 'react';
import type { Metadata } from 'next';
import ConviteForm from './ConviteForm';

export const metadata: Metadata = {
  title: 'Aceitar convite',
};

function FormSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="text-center space-y-1">
        <div className="h-7 bg-gray-200 rounded w-48 mx-auto" />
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

export default function ConvitePage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ConviteForm />
    </Suspense>
  );
}
