import { NextRequest } from 'next/server';
import { jsonOk, requireSession } from '@/server/auth';
import { buildDashboardSummary } from '@/server/domain';

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const periode =
    req.nextUrl.searchParams.get('periode') || auth.db.system_config.active_period;
  const summary = buildDashboardSummary(auth.db, auth.user, periode);

  return jsonOk(summary, auth.db);
}
