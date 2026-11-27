import { NextRequest } from 'next/server';
import {
  jsonError,
  jsonOk,
  requireSession,
  resolveDivisionScope,
} from '@/server/auth';

export async function GET(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR', 'MANAJER', 'KEPALA_DIVISI']);
  if (!auth.ok) return auth.response;

  const requestedDivisi = req.nextUrl.searchParams.get('divisi');
  const scope = resolveDivisionScope(auth.user, requestedDivisi);
  if (!scope.allowed) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh membaca audit log divisinya sendiri.',
      403,
      auth.db
    );
  }

  const userMap = new Map(auth.db.users.map((u) => [u.id_user, u]));

  const items = auth.db.audit_log
    .filter((log) => {
      if (scope.divisi && log.divisi !== scope.divisi) return false;
      return true;
    })
    .map((log) => {
      const actor = userMap.get(log.diubah_oleh);
      return {
        ...log,
        aktor_nama: actor?.nama ?? 'Sistem KPBS',
        aktor_role: actor?.role ?? 'ADMIN_HR',
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return jsonOk({ items }, auth.db);
}
