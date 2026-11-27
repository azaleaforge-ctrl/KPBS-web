'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiFetch, apiFetchWithMeta } from '@/lib/apiClient';
import type { DataMode, SessionUser } from '@/lib/types';

export interface AuthMeResponse {
  user: SessionUser;
  system: {
    dataMode: DataMode;
    activePeriod: string;
  };
}

export function useSession() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const { data, meta } = await apiFetchWithMeta<AuthMeResponse>('/api/auth/me');
      return {
        ...data,
        meta,
      };
    },
    retry: false,
  });

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      queryClient.clear();
      router.replace('/login');
    }
  };

  return {
    ...query,
    user: query.data?.user ?? null,
    dataMode: query.data?.system.dataMode ?? 'DEMO',
    activePeriod: query.data?.system.activePeriod ?? '2025-10',
    logout,
  };
}
