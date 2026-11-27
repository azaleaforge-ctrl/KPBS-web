import { jsonOk, requireSession } from '@/server/auth';
import { reseedDemoData } from '@/server/db';

export async function POST() {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const updated = await reseedDemoData();
  return jsonOk(
    {
      dataMode: updated.system_config.data_mode,
      totalKaryawan: updated.karyawan.length,
    },
    updated,
    200
  );
}
