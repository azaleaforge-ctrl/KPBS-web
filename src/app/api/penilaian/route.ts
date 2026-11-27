import { NextRequest } from 'next/server';
import type { Granularity, PenilaianStatus } from '@/lib/types';
import {
  jsonError,
  jsonOk,
  requireSession,
  resolveDivisionScope,
} from '@/server/auth';
import { buildEmployeeSummaries } from '@/server/domain';

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const sp = req.nextUrl.searchParams;
  const periode = sp.get('periode') || auth.db.system_config.active_period;
  const granularity = (sp.get('granularity') || 'MONTHLY') as Granularity;
  const statusFilter = sp.get('status') as PenilaianStatus | null;
  const requestedDivisi = sp.get('divisi');
  const requestedId = sp.get('idKaryawan');

  if (auth.user.role === 'KARYAWAN') {
    if (requestedId && requestedId !== auth.user.id_karyawan) {
      return jsonError(
        'FORBIDDEN',
        'Skor KPI bersifat rahasia. Anda hanya dapat melihat penilaian Anda sendiri.',
        403,
        auth.db
      );
    }
    const items = buildEmployeeSummaries(auth.db, {
      periode,
      granularity,
      idKaryawan: auth.user.id_karyawan,
      onlyApproved: true,
    });
    return jsonOk({ items, periode, granularity }, auth.db);
  }

  const scope = resolveDivisionScope(auth.user, requestedDivisi);
  if (!scope.allowed) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh mengakses penilaian divisinya sendiri.',
      403,
      auth.db
    );
  }

  let items = buildEmployeeSummaries(auth.db, {
    periode,
    granularity,
    divisi: scope.divisi,
    idKaryawan: requestedId,
    onlyApproved: false,
  });

  if (statusFilter) {
    items = items.filter((i) => i.status === statusFilter);
  }

  return jsonOk({ items, periode, granularity }, auth.db);
}
