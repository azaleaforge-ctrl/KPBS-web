import { NextRequest } from 'next/server';
import {
  jsonError,
  jsonOk,
  requireSession,
  resolveDivisionScope,
} from '@/server/auth';
import { round2 } from '@/lib/mbo';

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const requestedDivisi = req.nextUrl.searchParams.get('divisi');
  const scope = resolveDivisionScope(auth.user, requestedDivisi);
  if (!scope.allowed) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya dapat mengakses indikator divisinya sendiri.',
      403,
      auth.db
    );
  }

  const items = auth.db.indikator.filter((ind) => {
    if (scope.divisi && ind.divisi !== scope.divisi) return false;
    return true;
  });

  const totalBobot = round2(items.reduce((sum, i) => sum + i.bobot, 0));
  const isWeightValid = scope.divisi ? Math.abs(totalBobot - 100) < 0.001 : true;

  return jsonOk(
    {
      items,
      totalBobot,
      isWeightValid,
      lokasi: auth.db.lokasi_kpbs,
    },
    auth.db
  );
}
