import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppFrame } from '@/components/layout/AppFrame';
import { getSessionUser } from '@/server/auth';

export default async function ProtectedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  return <AppFrame>{children}</AppFrame>;
}
