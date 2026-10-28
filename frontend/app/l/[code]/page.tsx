'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/services/api';
import type { ApiResponse } from '@/types';

export default function TrackedLinkRedirectPage() {
  const params = useParams();
  const code = params?.code as string;
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!code) return;
    api.get<ApiResponse<{ target_url: string }>>(`/api/links/${code}`)
      .then((response) => window.location.replace(response.data.data.target_url))
      .catch(() => setError(true));
  }, [code]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f9f7] px-4 text-center">
      <div>
        <div className="mx-auto mb-4 size-10 animate-spin rounded-full border-4 border-[#9fc7a9] border-t-[#31543a]" />
        <h1 className="text-lg font-bold text-gray-900">{error ? 'Link não encontrado' : 'Abrindo a loja…'}</h1>
        <p className="mt-1 text-sm text-gray-500">{error ? 'Este link pode ter expirado ou sido digitado incorretamente.' : 'Você será redirecionado em instantes.'}</p>
      </div>
    </div>
  );
}
