import { LandingPage } from '@/components/landing/LandingPage';
import { getDefaultHomeForRole } from '@/lib/navigation';
import { getSessionUser } from '@/server/auth';
import { readDb } from '@/server/db';

export const dynamic = 'force-dynamic';

export default async function RootPage() {
  const [user, db] = await Promise.all([getSessionUser(), readDb()]);
  const isLoggedIn = Boolean(user);
  const homeHref = user ? getDefaultHomeForRole(user.role) : '/login';

  return (
    <LandingPage
      isLoggedIn={isLoggedIn}
      homeHref={homeHref}
      stats={{
        totalKaryawan: db.karyawan.length,
        totalIndikator: db.indikator.length,
        totalLokasi: db.lokasi_kpbs.length,
        totalDivisi: 6,
        dataMode: db.system_config.data_mode,
        activePeriod: db.system_config.active_period,
      }}
    />
  );
}
