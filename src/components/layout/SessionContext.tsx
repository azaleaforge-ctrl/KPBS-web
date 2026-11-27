'use client';

import { createContext, useContext } from 'react';
import type { DataMode, SessionUser } from '@/lib/types';

export interface AppSessionContextValue {
  user: SessionUser;
  dataMode: DataMode;
  activePeriod: string;
  logout: () => Promise<void>;
}

export const AppSessionContext = createContext<AppSessionContextValue | null>(
  null
);

export function useAppSession(): AppSessionContextValue {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error('useAppSession must be used within AppFrame');
  }
  return ctx;
}
