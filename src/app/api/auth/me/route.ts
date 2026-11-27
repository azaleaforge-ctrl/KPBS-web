import { jsonOk, requireSession } from '@/server/auth';

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  return jsonOk(
    {
      user: auth.user,
      system: {
        dataMode: auth.db.system_config.data_mode,
        activePeriod: auth.db.system_config.active_period,
      },
    },
    auth.db
  );
}
